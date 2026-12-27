// VERSION 3 (AMENDMENT-12.md): circuit2.cpp with MIX times as many PFC mixing cells (ungated excitatory cells) per memory cell; MIX=1 is circuit2.cpp.
// VERSION 2 (AMENDMENT-5.md). homeo: postsynaptic homeostasis replaces per-input mean subtraction; nmda: bistable NMDA-like maintenance; PFC learning with metaplasticity and scaling.
// Modular rate circuit: PFC (E/I, Dale), hippocampus-like sparse Hebbian module,
// basal-ganglia Go/NoGo (action + working-memory gates), dopamine TD error.
// Context is used in ONE place only: to decide the outcome of a response (see "ENVIRONMENT").
#include <Rcpp.h>
#include <random>
#include <algorithm>
#include <xmmintrin.h>
#include <pmmintrin.h>
using namespace Rcpp;
typedef std::vector<double> vd;

#ifndef MIX
#define MIX 1
#endif
static const int NGATED=80, NE=NGATED+80*MIX, NI=NE/4, NP=NE+NI, NH=400, ND=800, NU=45, NSENS=40, NST=4, NM=400, NT=40, NG=400, NMF=2*45+NE;   // NG: granule cells, NMF: mossy fibres; NT: thalamic relay cells, 10 per stripe
// striatal units: k%4 = 0 D1/action1, 1 D2/action1, 2 D1/action0, 3 D2/action0. Fixed push-pull output: D1 for, D2 against its action
static inline double msign(int k){ int q=k%4; return (q==0||q==3)?1.0:-1.0; }
// E units 0-79: gated maintenance stripes (4 x 20); 80-159: ungated input cells; 160-199: inhibitory
// input channels: 0-39 sensory, 40 fixation, 41-42 own action, 43 reward, 44 time-out
static const int EP[5]={20,25,15,15,25};        // fix, stim, action, outcome, delay (20 ms steps)

struct Rng{ uint64_t s[4]; double sp; bool has=false;            // xoshiro256+, seeded by splitmix64; polar normals
  static inline uint64_t rl(uint64_t x,int k){return (x<<k)|(x>>(64-k));}
  Rng(uint64_t z){ for(int i=0;i<4;i++){ z+=0x9e3779b97f4a7c15ULL; uint64_t y=z; y=(y^(y>>30))*0xbf58476d1ce4e5b9ULL; y=(y^(y>>27))*0x94d049bb133111ebULL; s[i]=y^(y>>31);} }
  inline double U(){ uint64_t r=s[0]+s[3],t=s[1]<<17; s[2]^=s[0];s[3]^=s[1];s[1]^=s[2];s[0]^=s[3];s[2]^=t;s[3]=rl(s[3],45); return (r>>11)*(1.0/9007199254740992.0);}
  inline double N(){ if(has){has=false;return sp;} double a,b,q; do{a=2*U()-1;b=2*U()-1;q=a*a+b*b;}while(q>=1||q==0); double m=std::sqrt(-2*std::log(q)/q); sp=b*m;has=true;return a*m; } };

static inline void axpy(int n,double a,const double*x,double*y){ for(int i=0;i<n;i++) y[i]+=a*x[i]; }
static inline double num(List P,const char*k){ return as<double>(P[k]); }
static double getd(List L,const char*k,double d){ return L.containsElementNamed(k)?as<double>(L[k]):d; }
static vd getv(List L,const char*k,int n,double d){ if(L.containsElementNamed(k)) return as<vd>(L[k]); return vd(n,d); }

// [[Rcpp::export]]
List circuit_init(List P,int seed){
  Rng R(1000003ULL*seed+17);
  double g=num(P,"g"), p=num(P,"p_conn");
  // recurrent PFC: W[i + NP*j] = weight j -> i ; columns >= NE are inhibitory
  vd W(NP*NP,0), Win(NP*NU,0), Whp(NP*NH,0), Fu(ND*NU,0), Fp(ND*NE,0), Mo(NH*ND,0), Wh(NH*NH,0), S(NSENS*4,0);
  double ke=p*160, ki=p*40, je=g/std::sqrt(ke);          // inputs per cell and their strength do not change with size
  auto pc=[&](int j){ return j<NGATED? p : j<NE? p/MIX : p*40.0/NI; };
  for(int j=0;j<NP;j++) for(int i=0;i<NP;i++) if(i!=j && R.U()<pc(j)){
    double m = j<NE ? je : -je*ke/ki*num(P,"inh");
    if(j<NGATED && i>=NGATED) m*=num(P,"g_gu");             // maintenance cells -> input cells and inhibitory cells
    W[i+NP*j]= m*std::exp(0.5*R.N()-0.125); }
  for(int j=0;j<NU;j++) for(int i=0;i<NP;i++) if(R.U()<0.2)
    Win[i+NP*j]=num(P,"g_in")*std::fabs(R.N())*(j<NSENS?0.35:1.0);
  for(int j=0;j<NH;j++) for(int i=0;i<NP;i++) if(R.U()<0.1) Whp[i+NP*j]=num(P,"g_hp")*std::fabs(R.N())*(i<NGATED?1.0:num(P,"hp_ungated"));
  for(int j=0;j<NU;j++) for(int i=0;i<ND;i++) if(R.U()<num(P,"d_hs")) Fu[i+ND*j]=0.3*std::fabs(R.N());
  for(int j=0;j<NE;j++) for(int i=0;i<ND;i++) if(R.U()<(j<NGATED?0.1:0.1/MIX)) Fp[i+ND*j]=std::fabs(R.N());
  for(int j=0;j<ND;j++) for(int i=0;i<NH;i++) if(R.U()<0.05) Mo[i+NH*j]=std::fabs(R.N());   // sparse, strong mossy-fibre-like input
  for(int j=0;j<NH;j++) for(int i=0;i<NH;i++) if(i!=j) Wh[j+NH*i]=0.02*R.U();
  for(int s=0;s<4;s++) for(int k=0;k<NSENS;k++) S[k+NSENS*s]= R.U()<0.3 ? 1.0:0.0;
  int nf=NE+NU, nv=NE+NH; vd aG(NE),aN(NE),gG(nf*NST),gN(nf*NST),vG(nv,0.1),vN(nv,0.1);
  for(auto&z:aG)z=0.2+0.05*R.U(); for(auto&z:aN)z=0.2+0.05*R.U();
  for(auto&z:gG)z=0.2+0.05*R.U(); for(auto&z:gN)z=0.2+0.05*R.U();
  List z0=List::create(_["W"]=W,_["Win"]=Win,_["Whp"]=Whp,_["Fu"]=Fu,_["Fp"]=Fp,_["Mo"]=Mo,_["Wh"]=Wh,_["S"]=S,
    _["aG"]=aG,_["aN"]=aN,_["gate"]=List::create(_["G"]=gG,_["N"]=gN),_["critic"]=List::create(_["G"]=vG,_["N"]=vN),
    _["xP"]=vd(NP,0),_["xbar"]=vd(NP,0),_["xH"]=vd(NH,0),_["rH"]=vd(NH,0),_["tr"]=vd(NH,0),_["th"]=vd(NH,0),
    _["last"]=vd{-1,0});            // last = {stimulus to repeat or -1, V of previous delay}
  z0["ec"]=vd(NU,0); z0["xD"]=vd(ND,0); z0["phase"]=0.0;
  vd Wd((NE-NGATED)*NGATED,0); for(auto&z:Wd) if(R.U()<num(P,"d_sst")) z=std::fabs(R.N());      // maintenance cells -> dendrite-targeting interneurons -> input cells
  z0["Wd"]=Wd; z0["dm"]=vd(NE-NGATED,0); z0["dv"]=vd(NE-NGATED,0.1); z0["mu"]=vd(NE+NH,0); z0["td"]=vd(ND,0); z0["tb"]=vd(NH,0);
  vd sF(NE*NM,0); for(auto&z:sF) if(R.U()<0.5) z=std::fabs(R.N())/std::sqrt(0.5*NE); z0["sF"]=sF;
  Rng RT(1000003ULL*seed+29); vd Ct(NT*NE,0); for(auto&z:Ct) if(RT.U()<0.2) z=std::fabs(RT.N());     // own stream: leaves every earlier connection unchanged
  z0["Ct"]=Ct; z0["xT"]=vd(NT,0); z0["xi"]=vd(NST,0); z0["mT"]=vd(NT,1.0);
  Rng RC(1000003ULL*seed+41); vd Mf(NG*NMF,0),Cn(NST*NU,0); for(auto&z:Mf) if(RC.U()<0.05) z=RC.N(); for(auto&z:Cn) z=0.1*RC.U();
  z0["Mf"]=Mf; z0["Pk"]=vd(NG*NU,0); z0["Cn"]=Cn; z0["uT"]=vd(NU,0); z0["mD"]=vd(ND,0); z0["mC"]=vd(NH,0); z0["mI"]=vd(NE-NGATED,0); return z0;
}

// ctx, stim: schedules made in R. act_tab/val_tab: 4 x 2 tables. flags: lesions and recording.
// [[Rcpp::export]]
List circuit_run(List st,List P,IntegerVector ctx,IntegerVector stim,NumericMatrix act_tab,NumericMatrix val_tab,List flags,int seed){
  unsigned int csr=_mm_getcsr(); _MM_SET_FLUSH_ZERO_MODE(_MM_FLUSH_ZERO_ON); _MM_SET_DENORMALS_ZERO_MODE(_MM_DENORMALS_ZERO_ON);
  Rng R(7919ULL*seed+3); int T=ctx.size();
  vd W=as<vd>(st["W"]),Win=as<vd>(st["Win"]),Whp=as<vd>(st["Whp"]),Fu=as<vd>(st["Fu"]),Fp=as<vd>(st["Fp"]),
     Wh=as<vd>(st["Wh"]),S=as<vd>(st["S"]),aG=as<vd>(st["aG"]),aN=as<vd>(st["aN"]);
  List gt=st["gate"],cr=st["critic"]; vd gG=as<vd>(gt["G"]),gN=as<vd>(gt["N"]),vG=as<vd>(cr["G"]),vN=as<vd>(cr["N"]);
  double phase=as<double>(st["phase"]); vd xD=as<vd>(st["xD"]),Mo=as<vd>(st["Mo"]),Id(ND),rD(ND),tD(ND); vd ec=as<vd>(st["ec"]),tb=as<vd>(st["tb"]); vd xP=as<vd>(st["xP"]),xb=as<vd>(st["xbar"]),xH=as<vd>(st["xH"]),rH=as<vd>(st["rH"]),tr=as<vd>(st["tr"]),th=as<vd>(st["th"]),last=as<vd>(st["last"]);
  const double al=20/num(P,"tau"),alH=20/num(P,"tauH"),gc=num(P,"g_closed"),sigP=num(P,"sig_p"),sigU=getd(flags,"sig_in",num(P,"sig_in")),
    pr=num(P,"pert_rate")*0.02,pa=num(P,"pert_amp"),bias=num(P,"bias"),K=num(P,"k_h"),cH=num(P,"c_h"),gHu=num(P,"g_hu"),gHp=num(P,"g_hpfc"),gM=num(P,"g_mossy"),
    eta=num(P,"eta_h"),aB=20/num(P,"tau_bar"),tauEC=num(P,"tau_ec"),gRec=num(P,"th_rec"),gInp=num(P,"th_inp"),sigD=getd(flags,"sig_dg",num(P,"sig_dg")),kD=getd(flags,"k_dg",num(P,"k_dg")),dTr=std::exp(-20/num(P,"tau_tr")),hdec=num(P,"h_decay"),etaTh=num(P,"eta_th"),
    lrA=num(P,"lr_a"),lrG=num(P,"lr_g"),lrV=num(P,"lr_v"),lrP=num(P,"lr_p"),gam=num(P,"gamma"),lam=num(P,"lambda"),
    beta=num(P,"beta"),rTO=num(P,"r_timeout"),wmax=num(P,"wmax");
  const double alG=20/num(P,"tau_gated"), gBias=num(P,"g_bias"); const bool outRet=num(P,"out_ret")>0; const double outF=num(P,"out_from"); const bool dgpl=getd(flags,"dg_plastic",1)>0; const int NF=NE-NGATED; const double kDen=getd(flags,"k_dend",num(P,"k_dend")), aMu=num(P,"a_mu"), etaS=getd(flags,"sst_plastic",1)*num(P,"eta_sst"), homeo=num(P,"homeo"), ffi=homeo>0?0.0:getd(flags,"ffi",num(P,"ffi")), aTh=num(P,"a_thr"), Jn=getd(flags,"nmda",num(P,"nmda")), nTh=num(P,"nmda_th"), nRel=num(P,"nmda_rel"); vd thS=getv(st,"thS",NM,0.0),thG=getv(st,"thG",NST,0.0),thV=getv(st,"thV",1,0.0),sN=getv(st,"sN",NGATED,0.0),mR=getv(st,"mR",NP,0.0); vd Wd=as<vd>(st["Wd"]),dm=as<vd>(st["dm"]),dvv=as<vd>(st["dv"]),mu=as<vd>(st["mu"]),dI(NF),sI(NP); vd sF=as<vd>(st["sF"]),hS(NM),tS(NM),eS(NM,0.0),eSx(NE,0.0); const bool msn=getd(flags,"msn",1)>0; const int KS=(int)num(P,"k_msn"); const double lrS=num(P,"lr_s"),betaS=num(P,"beta_s"); const bool thal=getd(flags,"thal",num(P,"thal"))>0; const double tonic=num(P,"t_tonic"),wTRN=getd(flags,"w_trn",num(P,"w_trn")),sigT=num(P,"sig_thal"),betaT=num(P,"beta_t");
  vd Ct=as<vd>(st["Ct"]),xT=as<vd>(st["xT"]),xi=as<vd>(st["xi"]),mT=as<vd>(st["mT"]),rTs(NST,0.0),It(NT); Rng RT(6007ULL*seed+11);
  vd mTh=getv(flags,"maskT",NT,1.0); const bool replay=flags.containsElementNamed("thal_replay"); NumericMatrix TR(0,0); if(replay) TR=as<NumericMatrix>(flags["thal_replay"]);   // T x 20, same layout as the recorded gate
  // metaplasticity: a cell's learning rate falls with the number of times it has already rewritten its input weights
  const double m0=getd(flags,"meta",1)>0? num(P,"m0"):0; vd mD=as<vd>(st["mD"]),mC=as<vd>(st["mC"]),mI=as<vd>(st["mI"]);
  // arousal (AMENDMENT-6): unsigned outcome surprise relative to its recent mean; diffuse, blind to context and stimulus
  const double amH=num(P,"amy_h"),amS=num(P,"amy_s"),neR=num(P,"ne_reset"),amV=getd(P,"amy_val",0); const bool amCr=getd(P,"amy_critic",1)>0;   // amy_val: -1 only worse than expected, +1 only better, 0 both
  const bool amy=amH>0||amS>0||neR>0, yoke=getd(flags,"amy_yoke",0)>0;
  vd am=getv(st,"am",2,1.0),aHist; Rng RA(4001ULL*seed+7); NumericVector oAr(T),oV(T);
  // awake replay at the outcome (AMENDMENT-9): CA3 runs on its recurrent synapses, recently active cells adapted; the outcome's dopamine also reaches critic synapses of replayed cells
  const double swr=getd(flags,"swr",0), swrA=getd(flags,"swr_adapt",1); const bool swrSh=getd(flags,"swr_shuffle",0)>0; const int SWN=8; vd sH(NH,0.0),qR(NH),qA(NH),qI(NH),qT(NH),qS(NH); Rng RS(5003ULL*seed+13);
  NumericMatrix oSw(swr>0&&getd(flags,"rec",0)>0?T:0,NH); auto arM=[&](double w){ return w>0? 1+w*(am[0]-1):1.0; };
  auto slowdown=[&](double m){ return m0>0? 1/(1+m/m0):1.0; };
  const bool strpl=getd(flags,"str_plastic",1)>0, gatpl=getd(flags,"gate_plastic",1)>0;
  const bool cb=thal&&getd(flags,"cb",num(P,"cb"))>0, cbpl=getd(flags,"cb_plastic",1)>0; const double etaC=num(P,"eta_cb"),gCb=num(P,"g_cb"),lrC=num(P,"lr_cb");
  vd Mf=as<vd>(st["Mf"]),Pk=as<vd>(st["Pk"]),Cn=as<vd>(st["Cn"]),uT=as<vd>(st["uT"]),gI(NG),gS(NG),cE(NU,0.0),eC(NST*NU,0.0),dC(NST,0.0); std::vector<std::vector<std::pair<int,double>>> gq(5); int gp=0; NumericVector oE(T);
  vd en(NU),chg(NU,1.0); for(int j=0;j<NSENS;j++)chg[j]=num(P,"w_hs"); chg[40]=0.3; chg[41]=chg[42]=num(P,"w_ha"); chg[43]=chg[44]=num(P,"w_ho");
  const double etaD=num(P,"eta_dg"),etaTd=num(P,"eta_td"); vd td=as<vd>(st["td"]); const bool theta=getd(flags,"theta",1)>0; const bool slow=getd(flags,"slow",1)>0,pfcpl=slow&&getd(flags,"pfc_plastic",1)>0&&lrP>0,hebb=getd(flags,"hebb",1)>0,rec=getd(flags,"rec",0)>0;
  const int gmode=(int)getd(flags,"gate_mode",0);  // 0 learned, 1 open, 2 closed, 3 random, 4 hand-set (diagnostic upper bound only)
  vd mP=getv(flags,"maskP",NP,1.0), mH=getv(flags,"maskH",NH,1.0);   // 0 = silenced; other values rescale
  // optional removal of activity axes: orthonormal columns, centre, epochs in which it applies
  bool hasAx=flags.containsElementNamed("axis"); NumericMatrix AX(0,0); vd axc(NP+NH,0.0),axe(5,0.0);
  if(hasAx){ AX=as<NumericMatrix>(flags["axis"]); axc=as<vd>(flags["axis_centre"]); axe=as<vd>(flags["axis_epochs"]); }
  // sparse lists
  std::vector<std::vector<int>> outH(NH);
  for(int j=0;j<NH;j++) for(int i=0;i<NP;i++) if(Whp[i+NP*j]!=0) outH[j].push_back(i);
  vd eW(pfcpl?NP*NP:0,0),eH(pfcpl?NP*NH:0,0),rP(NP),u(NU),I(NP),Ih(NH),tmp(NH),F(NP),ra(NH),dv(NH),Ir(NH); std::vector<int> act(NH);
  int nf=NE+NU,nv=NE+NH; vd eA(NE,0),eG(nf*NST,0),eV(nv,0),phi(nv),fg(nf),fa(NE); double alpha[NST];
  NumericMatrix rPreP(rec?T:0,NP),rPostP(rec?T:0,NP),rPreH(rec?T:0,NH),rPostH(rec?T:0,NH);
  IntegerVector oS(T),oA(T),oC(T),oRep(T); NumericVector oR(T),oP(T),oD(T); NumericMatrix oG(T,5*NST);
  vd sF0(NM,0.0); for(int k=0;k<NM;k++) for(int i=0;i<NE;i++) sF0[k]+=sF[i+NE*k];      // scaling set-point: total weight on entry, conserved by learning
  vd wE(NP,0.0),wH(NP,0.0); for(int j=0;j<NE;j++) for(int i=0;i<NP;i++) wE[i]+=W[i+NP*j]; for(int j=0;j<NH;j++) for(int i=0;i<NP;i++) wH[i]+=Whp[i+NP*j];
  const bool scale=getd(flags,"pfc_scale",num(P,"pfc_scale"))>0;
  auto rates=[&](){ for(int i=0;i<NP;i++) rP[i]= xP[i]>0? std::tanh(xP[i])*mP[i]:0; };
  auto apply=[&](vd&G,vd&N,const vd&e,double k){ for(size_t i=0;i<e.size();i++) if(e[i]!=0){ G[i]=std::max(0.0,G[i]+k*e[i]); N[i]=std::max(0.0,N[i]-k*e[i]); } };
  auto value=[&](){ double s=1e-6; for(int i=0;i<NE;i++){phi[i]=rP[i]-ffi*mu[i]; s+=phi[i]*phi[i];} double q=1e-6; for(int i=0;i<NH;i++){double z=rH[i]-ffi*mu[NE+i]; phi[NE+i]=z; q+=z*z;}
    s=1/std::sqrt(2*s); q=1/std::sqrt(2*q); double v=0; for(int i=0;i<nv;i++){ phi[i]*= i<NE?s:q; v+=(vG[i]-vN[i])*phi[i]; } if(homeo>0){ double d0=v; v-=thV[0]; thV[0]+=aTh*(d0-thV[0]); } return v; };
  auto learn=[&](double d){ const double sa=arM(amS),sv=amCr?sa:1.0;                    // one scalar, dopamine, multiplies every eligibility trace
    if(slow){ apply(vG,vN,eV,lrV*d*sv); if(!strpl); else if(!msn) apply(aG,aN,eA,lrA*d); else for(int k=0;k<NM;k++) if(eS[k]!=0){ double c=lrS*d*sa*eS[k]; double*w=&sF[NE*k]; for(int i=0;i<NE;i++) if(w[i]>0) w[i]=std::max(1e-9,w[i]+c*eSx[i]);
        if(homeo>0){ double o=0; for(int i=0;i<NE;i++) o+=w[i]; o=sF0[k]/o; for(int i=0;i<NE;i++) w[i]*=o; } }   // cortex -> striatum: excitatory, three-factor
      if(gatpl) apply(gG,gN,eG,lrG*d*sa);
      if(pfcpl){ double k=lrP*std::max(-1.0,std::min(1.0,d)); vd ch(NP,0.0);
        for(int j=0;j<NP;j++) for(int i=0;i<NP;i++){ double&w=W[i+NP*j]; if(w==0) continue; double q0=k*slowdown(mR[i])*eW[i+NP*j]; ch[i]+=std::fabs(q0); w+=q0;
          if(j<NE) w=std::min(wmax,std::max(1e-6,w)); else w=std::max(-4*wmax,std::min(-1e-6,w)); }   // Dale: sign never changes
        for(int j=0;j<NH;j++) for(int i:outH[j]){ double&w=Whp[i+NP*j]; w=std::min(wmax,std::max(1e-6,w+k*slowdown(mR[i])*eH[i+NP*j])); }
        for(int i=0;i<NP;i++) mR[i]+=ch[i]/(wE[i]+1e-9);
        if(scale){ vd a1(NP,0.0),a2(NP,0.0); for(int j=0;j<NE;j++) for(int i=0;i<NP;i++) a1[i]+=W[i+NP*j]; for(int j=0;j<NH;j++) for(int i:outH[j]) a2[i]+=Whp[i+NP*j];
          for(int j=0;j<NE;j++) for(int i=0;i<NP;i++) if(a1[i]>0) W[i+NP*j]*=wE[i]/a1[i]; for(int j=0;j<NH;j++) for(int i:outH[j]) Whp[i+NP*j]*=wH[i]/a2[i]; } } }
    if(cb&&slow) for(int i=0;i<NST*NU;i++) if(eC[i]!=0) Cn[i]=std::min(4.0,std::max(0.0,Cn[i]+lrC*d*eC[i])); if(cb) for(auto&z:eC) z*=lam*gam;
    double q=lam*gam; for(auto&z:eV)z*=q; for(auto&z:eA)z*=q; for(auto&z:eS)z*=q; for(auto&z:eG)z*=q;
    if(pfcpl){ for(auto&z:eW)z*=q; for(auto&z:eH)z*=q; } };
  double Vprev=last[1]; rates();
  for(int t=0;t<T;t++){
    bool repeat= last[0]>=0; int s= repeat? (int)last[0] : stim[t]; int a=0; double r=0; bool ok=false;
    vd acP(NP,0),acH(NH,0),aqP(NP,0),aqH(NH,0); double out_to=0,out_rw=0,dRPE=0;
    for(int e=0;e<5;e++){
      std::fill(u.begin(),u.end(),0.0);
      if(e==0) u[40]=1; if(e==1){u[40]=1; for(int k=0;k<NSENS;k++)u[k]=S[k+NSENS*s];}
      if(e==2||e==3) u[41+a]=1; if(e==3){u[43]=out_rw;u[44]=out_to;}
      vd u0=u;
      if(!thal){ double n=1e-6; for(int i=0;i<NE;i++){fg[i]=rP[i]-ffi*mu[i];n+=fg[i]*fg[i];} for(int k=0;k<NU;k++){fg[NE+k]=u0[k];n+=u0[k]*u0[k];} n=1/std::sqrt(n); for(auto&z:fg)z*=n;
        for(int q=0;q<NST;q++){ double L=0; for(int i=0;i<nf;i++) L+=(gG[i+nf*q]-gN[i+nf*q])*fg[i]; if(homeo>0){ double d0=L; L-=thG[q]; thG[q]+=aTh*(d0-thG[q]); } double p=1/(1+std::exp(-(beta*L+gBias))); double x=R.U();   // gBias<0: tonic pallidal inhibition, closed by default
         
          bool open= gmode==4? (e!=1&&e!=2): gmode==1? true: gmode==2? false: gmode==3? x<0.5 : x<p; alpha[q]=open?1.0:gc; oG(t,e*NST+q)=open;
          if(gmode==0) for(int i=0;i<nf;i++) eG[i+nf*q]+=((open?1.0:0.0)-p)*fg[i]; } }
      std::fill(fa.begin(),fa.end(),0.0);
      for(int k=0;k<EP[e];k++){
        if(thal){ double n=1e-6; for(int i=0;i<NE;i++){fg[i]=rP[i]-ffi*mu[i];n+=fg[i]*fg[i];} for(int q=0;q<NU;q++){fg[NE+q]=u0[q];n+=u0[q]*u0[q];} n=1/std::sqrt(n); for(auto&z:fg)z*=n;
          if(cb){ // forward model: granule state 100 ms ago predicts the present input; mismatch excites the relay cells
            auto&G0=gq[gp]; std::fill(cE.begin(),cE.end(),0.0); double g2=1e-9; for(auto&z:G0){ g2+=z.second*z.second; for(int j=0;j<NU;j++) cE[j]+=z.second*Pk[z.first+NG*j]; }
            for(int j=0;j<NU;j++){ double er=u0[j]-cE[j]; if(cbpl&&!G0.empty()) for(auto&z:G0) Pk[z.first+NG*j]+=etaC*er*z.second/g2; cE[j]=std::min(1.0,std::fabs(er))*(j<NSENS?0.3:1.0); }
            if(e==3) oE[t]+=(cE[43]+cE[44])/EP[3];
            std::fill(gI.begin(),gI.end(),0.0); for(int j=0;j<NU;j++){ if(u0[j]!=0) axpy(NG,u0[j],&Mf[NG*j],gI.data()); if(uT[j]>1e-4) axpy(NG,uT[j],&Mf[NG*(NU+j)],gI.data()); uT[j]+=0.1*(u0[j]-uT[j]); }
            for(int j=0;j<NE;j++) if(rP[j]>0) axpy(NG,0.5*rP[j],&Mf[NG*(2*NU+j)],gI.data());
            gS=gI; std::nth_element(gS.begin(),gS.begin()+20,gS.end(),std::greater<double>()); double c0=gS[20]; G0.clear(); for(int i=0;i<NG;i++) if(gI[i]>c0) G0.push_back({i,gI[i]-c0}); gp=(gp+1)%5;
            for(int q=0;q<NST;q++){ dC[q]=0; for(int j=0;j<NU;j++) dC[q]+=gCb*Cn[q+NST*j]*cE[j]; } }
          std::fill(It.begin(),It.end(),0.0); for(int j=0;j<NE;j++) if(rP[j]>0) axpy(NT,rP[j],&Ct[NT*j],It.data());
          double tot=0; for(double z:rTs) tot+=z; vd nw(NST,0.0); const int c=NT/NST;
          for(int q=0;q<NST;q++){ double L=0; for(int i=0;i<nf;i++) L+=(gG[i+nf*q]-gN[i+nf*q])*fg[i];
            double gpi=2*tonic/(1+std::exp(betaT*L));                                   // Go lowers, NoGo raises pallidal inhibition
            xi[q]=0.9*xi[q]+0.436*RT.N();                                               // slow drive fluctuation, unit s.d., ~200 ms
            if(slow) for(int i=0;i<nf;i++) eG[i+nf*q]+=0.1*xi[q]*fg[i]; if(cb&&slow) for(int j=0;j<NU;j++) eC[q+NST*j]+=0.1*xi[q]*cE[j];                // tag: own fluctuation x cortical input
            for(int m=q*c;m<(q+1)*c;m++){ mT[m]+=5e-4*(It[m]-mT[m]); double ex=It[m]/(mT[m]+0.05);
              xT[m]+=0.33*(-xT[m]+0.5+ex+dC[q]-gpi-wTRN*(tot-rTs[q])/(NST-1)+(slow?sigT*xi[q]:0.0)); nw[q]+=std::min(1.0,std::max(0.0,xT[m]))*mTh[m]/c; } }
          rTs=nw; for(int q=0;q<NST;q++){ double v= replay?TR(t,e*NST+q):rTs[q]; if(gmode!=0) v= gmode==1?1:gmode==2?0:gmode==3?(k==0?(double)(RT.U()<0.5):(alpha[q]>0.5)):(e!=1&&e!=2);
            alpha[q]=gc+(1-gc)*v; oG(t,e*NST+q)+=v/EP[e]; } }
        for(int j=0;j<NSENS;j++) u[j]=std::max(0.0,u0[j]+sigU*R.N());
        std::fill(I.begin(),I.end(),bias);
        for(int j=0;j<NP;j++) if(rP[j]>0) axpy(NP,rP[j],&W[NP*j],I.data());
        std::fill(sI.begin(),sI.end(),0.0); for(int j=0;j<NSENS;j++) if(u[j]>0) axpy(NP,u[j],&Win[NP*j],sI.data());
        for(int j=NSENS;j<NU;j++) if(u[j]>0) axpy(NP,u[j],&Win[NP*j],I.data());
        if(kDen>0){ std::fill(dI.begin(),dI.end(),0.0); for(int j=0;j<NGATED;j++) if(rP[j]>0) axpy(NF,rP[j],&Wd[NF*j],dI.data());
          for(int i=0;i<NF;i++){ double z=dI[i]-dm[i]; dm[i]+=2e-4*z; dvv[i]+=2e-4*(z*z-dvv[i]); double y=z/std::sqrt(dvv[i]+1e-4); sI[NGATED+i]*=2/(1+std::exp(kDen*y)); dI[i]=y; }
          vd dW(NF,0.0),sW(NF,1e-9); if(etaS>0&&k%5==0) for(int j=0;j<NGATED;j++){ double x=rP[j]-mu[j]; for(int i=0;i<NF;i++){ double&w=Wd[i+NF*j]; if(w>0){ double o=w; w=std::max(1e-6,w+etaS*slowdown(mI[i])*std::max(-3.0,std::min(3.0,dI[i]))*x); dW[i]+=std::fabs(w-o); sW[i]+=o; } }   // Hebbian covariance on interneuron input
          } if(etaS>0&&k%5==0) for(int i=0;i<NF;i++) mI[i]+=dW[i]/sW[i];
          if(etaS>0&&k==0) for(int i=0;i<NF;i++){ double n=1e-9; for(int j=0;j<NGATED;j++) n+=Wd[i+NF*j]*Wd[i+NF*j]; n=4/std::sqrt(n); for(int j=0;j<NGATED;j++) Wd[i+NF*j]*=n; } }   // homeostatic midpoint and gain
        for(int i=0;i<NP;i++) I[i]+=sI[i];
        if(!outRet||!theta||phase>=outF) for(int j=0;j<NH;j++) if(rH[j]>0) axpy(NP,(outRet&&theta?10.0/(10-outF):1.0)*rH[j],&Whp[NP*j],I.data());   // output in the recurrent half only
        // theta: 100 ms input half (recurrence suppressed), 100 ms recurrent half (input suppressed); lesion = constant means
        bool enc= phase<5; phase=std::fmod(phase+1,10.0);
        double gi= theta? (enc?1.0:gInp):0.5*(1+gInp), gr= theta? (enc?gRec:1.0):0.5*(1+gRec), nz= theta? (enc?sigD:0.0):sigD/std::sqrt(2.0);
        std::fill(Id.begin(),Id.end(),0.0);
        { double n=1e-9; for(int j=0;j<NU;j++){ double z=std::min(1.0,std::max(0.0,(u[j]-0.6)/0.4)); ec[j]+=0.3*z*(1-ec[j])-ec[j]*20/tauEC; en[j]=ec[j]*chg[j]; n+=en[j]*en[j]; }
          n=1/std::sqrt(n+0.001); for(int j=0;j<NU;j++){ en[j]*=n; if(en[j]>1e-4) axpy(ND,gHu*en[j],&Fu[ND*j],Id.data()); } }   // divisively normalised entorhinal input
        for(int j=0;j<NE;j++) if(rP[j]>0) axpy(ND,gHp*rP[j],&Fp[ND*j],Id.data());
        for(int i=0;i<ND;i++){ xD[i]+=0.5*(-xD[i]+Id[i]*(1+nz*R.N())); tD[i]=xD[i]-td[i]; }
        std::nth_element(tD.begin(),tD.begin()+(int)kD,tD.end(),std::greater<double>());
        { double cu=tD[(int)kD],mx1=-1e9; for(int i=0;i<ND;i++) mx1=std::max(mx1,xD[i]-td[i]); double m=mx1-cu+1e-9; for(int i=0;i<ND;i++){ double z=xD[i]-td[i]; rD[i]= z>cu? (z-cu)/m:0; } }
        // competitive learning: winners move their input weights towards the current input; thresholds equalise use
        if(dgpl&&(!theta||enc)){ for(int i=0;i<ND;i++) if(rD[i]>0){ double q=etaD*arM(amH)*rD[i]*slowdown(mD[i]); mD[i]+=q; for(int j=0;j<NU;j++) Fu[i+ND*j]+=q*(en[j]-Fu[i+ND*j]); }
          for(int i=0;i<ND;i++) td[i]+=etaTd*slowdown(mD[i])*((rD[i]>0?1.0:0.0)-kD/ND); }
        for(int i=0;i<NH;i++) Ih[i]= (!theta||enc)? -th[i]:0.0;   // homeostatic threshold belongs to the input half
        { double sD=1e-9; for(double z:rD) sD+=z; double c=gM*gi*10/sD; for(int j=0;j<ND;j++) if(rD[j]>0) axpy(NH,c*rD[j],&Mo[NH*j],Ih.data()); }
        if(cH>0&&gr>0){ int na=0; for(int j=0;j<NH;j++) if(rH[j]>0){ act[na]=j; ra[na++]=rH[j]; }   // recurrent drive, divisively normalised
          double mr=0; for(int i=0;i<NH;i++){ const double*w=&Wh[NH*i]; double z=0; for(int q=0;q<na;q++) z+=w[act[q]]*ra[q]; Ir[i]=z; mr=std::max(mr,z); }
          double c=cH*gr/(mr+0.005); for(int i=0;i<NH;i++) Ih[i]+=c*Ir[i]; }
        const double rst= neR>0? 1-neR*std::min(1.0,std::max(0.0,am[0]-1.5)):1.0; if(amy) am[0]+=0.02*(1-am[0]);
        vd rOld=rP, hOld=rH;
        for(int i=0;i<NP;i++){ double gg= i<NGATED? alpha[i/(NGATED/NST)]:1.0; double dx;
          if(Jn>0&&i<NGATED){ sN[i]+=0.2*(1/(1+std::exp(-(rP[i]-nTh)/0.05))-sN[i]); dx=al*(-xP[i]+gg*I[i]+Jn*(1-nRel*gg)*rst*sN[i])+sigP*R.N(); }   // NMDA-like current, 100 ms, voltage-dependent
          else dx=(i<NGATED?alG:al)*gg*(-xP[i]+I[i])+sigP*R.N()*std::sqrt(gg);
          if(slow&&R.U()<pr) dx+=pa*(2*R.U()-1); xP[i]+=dx; }
        for(int i=0;i<NH;i++){ xH[i]+=alH*(-xH[i]+Ih[i])+0.02*R.N(); tmp[i]=xH[i]; }
        std::nth_element(tmp.begin(),tmp.begin()+(int)K,tmp.end(),std::greater<double>()); double cut=tmp[(int)K];
        double mx=*std::max_element(xH.begin(),xH.end())-cut+1e-9;      // k-winners: idealised feedback inhibition
        for(int i=0;i<NH;i++) rH[i]= xH[i]>cut? (xH[i]-cut)/mx*mH[i]:0;
        rates(); for(int i=0;i<NE;i++) mu[i]+=aMu*(rP[i]-mu[i]); for(int i=0;i<NH;i++) mu[NE+i]+=aMu*(rH[i]-mu[NE+i]);
        if(hasAx&&axe[e]>0) for(int d=0;d<AX.ncol();d++){ double c=0; for(int i=0;i<NP;i++) c+=(rP[i]-axc[i])*AX(i,d); for(int i=0;i<NH;i++) c+=(rH[i]-axc[NP+i])*AX(NP+i,d);
          for(int i=0;i<NP;i++) rP[i]=std::max(0.0,rP[i]-c*AX(i,d)); for(int i=0;i<NH;i++) if(AX(NP+i,d)!=0) rH[i]=std::max(0.0,rH[i]-c*AX(NP+i,d)); }
        if(pfcpl){ for(int i=0;i<NP;i++){ double f=xP[i]-xb[i]; F[i]=f*f*f; }
          for(int j=0;j<NP;j++) if(rOld[j]>0) axpy(NP,rOld[j],F.data(),&eW[NP*j]);
          for(int j=0;j<NH;j++) if(hOld[j]>0) axpy(NP,hOld[j],F.data(),&eH[NP*j]); }
        for(int i=0;i<NP;i++) xb[i]=0.5*xb[i]+0.5*xP[i];
        // Hebbian covariance: active post unit moves its weights towards (trace of earlier pre activity - its long-run mean)
        if(hebb){ for(int j=0;j<NH;j++) dv[j]=tr[j]-tb[j];
          if(!theta||enc) for(int i=0;i<NH;i++) if(rH[i]>0){ double q=eta*arM(amH)*rH[i]*slowdown(mC[i]); mC[i]+=q; double*w=&Wh[NH*i]; for(int j=0;j<NH;j++) w[j]=std::max(0.0,w[j]+q*(dv[j]-w[j])); w[i]=0; }
          if(!theta||enc) for(int i=0;i<NH;i++) th[i]+=etaTh*slowdown(mC[i])*((rH[i]>0?1.0:0.0)-K/NH); }
        if(!theta||enc) for(int i=0;i<NH;i++){ tr[i]=dTr*tr[i]+(1-dTr)*rH[i]; if(hebb) tb[i]+=aB*(tr[i]-tb[i]); }   // plasticity and its trace: input half only
        if(e==1&&k>=EP[1]-5) for(int i=0;i<NE;i++) fa[i]+=rP[i];
        if(rec){ if(e==0) {for(int i=0;i<NP;i++)acP[i]+=rP[i]/EP[0]; for(int i=0;i<NH;i++)acH[i]+=rH[i]/EP[0];}
          if(e==1&&k>=10){double w=1.0/(EP[1]-10); /* 200-500 ms after onset: before the choice, so no action signal */  for(int i=0;i<NP;i++)aqP[i]+=rP[i]*w; for(int i=0;i<NH;i++)aqH[i]+=rH[i]*w;} }
      }
      if(hebb&&hdec>0) for(auto&z:Wh) z*=(1-hdec);
      if(e==1) sH=rH; if(e==2) continue;
      double V=value(), rr=0; if(e==1) oV[t]=V;
      if(e==3) rr=r; double d=rr+gam*V-Vprev; if(e==3){ dRPE=d; if(amy){ double sd= amV<0? std::max(0.0,-d): amV>0? std::max(0.0,d):std::fabs(d), z=std::min(4.0,sd/(am[1]+1e-3)); am[1]+=0.005*(sd-am[1]); aHist.push_back(z); int h=aHist.size(),w=std::min(h,200); am[0]= yoke? aHist[h-1-(int)(RA.U()*w)]:z; oAr[t]=am[0]; } }
      if(e==3&&swr>0){
        qR=rH; std::fill(qS.begin(),qS.end(),0.0); double mx0=1e-9; for(double z:sH) mx0=std::max(mx0,z); for(int i=0;i<NH;i++) qA[i]=sH[i]/mx0;
        for(int n=0;n<SWN;n++){
          double mr=0; for(int i=0;i<NH;i++){ const double*w=&Wh[NH*i]; double z=0; for(int j=0;j<NH;j++) if(qR[j]>0) z+=w[j]*qR[j]; qI[i]=z; mr=std::max(mr,z); }
          for(int i=0;i<NH;i++){ qI[i]=qI[i]/(mr+0.005)-swrA*qA[i]; qT[i]=qI[i]; }
          std::nth_element(qT.begin(),qT.begin()+(int)K,qT.end(),std::greater<double>()); double cu=qT[(int)K],mx=*std::max_element(qI.begin(),qI.end())-cu+1e-9;
          for(int i=0;i<NH;i++){ qR[i]= qI[i]>cu? (qI[i]-cu)/mx*mH[i]:0; qA[i]=0.8*qA[i]+0.2*qR[i]; qS[i]+=qR[i]/SWN; } }
        if(swrSh) for(int i=NH-1;i>0;i--) std::swap(qS[i],qS[(int)(RS.U()*(i+1))]);
        double q=1e-9; for(double z:qS) q+=z*z; q=1/std::sqrt(2*q);                       // same normalisation as the critic's hippocampal input
        if(slow) for(int i=0;i<NH;i++) if(qS[i]>0){ double c=swr*lrV*d*q*qS[i]; vG[NE+i]=std::max(0.0,vG[NE+i]+c); vN[NE+i]=std::max(0.0,vN[NE+i]-c); }
        if(oSw.nrow()>0) for(int i=0;i<NH;i++) oSw(t,i)=qS[i]; }
      learn(d); Vprev=V; for(int i=0;i<nv;i++) eV[i]+=phi[i];
      if(e==1){
        double n=1e-9; for(int i=0;i<NE;i++) fa[i]=fa[i]/5-ffi*mu[i]; for(double z:fa)n+=z*z; n=1/std::sqrt(n); double L=0; for(int i=0;i<NE;i++){fa[i]*=n; L+=(aG[i]-aN[i])*fa[i];}
        if(msn){ L=0; for(int k=0;k<NM;k++){ const double*w=&sF[NE*k]; double z=0; for(int i=0;i<NE;i++) z+=w[i]*fa[i]; if(homeo>0){ hS[k]=z-thS[k]; thS[k]+=aTh*(z-thS[k]); } else hS[k]=z; }
          tS=hS; std::nth_element(tS.begin(),tS.begin()+KS,tS.end(),std::greater<double>()); double c=std::max(0.0,tS[KS]);     // collateral inhibition: k winners
          for(int k=0;k<NM;k++){ hS[k]= hS[k]>c?hS[k]:0; L+=msign(k)*hS[k]; } L*=betaS/(beta*std::sqrt((double)KS)); }
        double p=1/(1+std::exp(-beta*L)); a=R.U()<p?1:0; oP[t]=p; for(int i=0;i<NE;i++) eA[i]+=(a-p)*fa[i];
        eSx=fa; for(int k=0;k<NM;k++) eS[k]= hS[k]>0? (a-p)*msign(k):0;      // tag: active striatal cells of the chosen/unchosen channel
        // ---------------- ENVIRONMENT: the only use of context ----------------
        int c=ctx[t]-1; ok= a==(int)act_tab(s,c); bool rw= ok && val_tab(s,c)>0;
        out_rw=rw; out_to=!ok; r= rw?1.0:(ok?0.0:rTO); last[0]= (!ok&&val_tab(s,c)==0)? s:-1;
        // -----------------------------------------------------------------------
      }
    }
    oS[t]=s+1;oA[t]=a;oC[t]=ok;oR[t]=r;oRep[t]=repeat;oD[t]=dRPE;
    if(rec){ for(int i=0;i<NP;i++){rPreP(t,i)=acP[i];rPostP(t,i)=aqP[i];} for(int i=0;i<NH;i++){rPreH(t,i)=acH[i];rPostH(t,i)=aqH[i];} }
    if(t%200==0) checkUserInterrupt();
  }
  last[1]=Vprev; _mm_setcsr(csr);
  List ns=List::create(_["W"]=W,_["Win"]=Win,_["Whp"]=Whp,_["Fu"]=Fu,_["Fp"]=Fp,_["Mo"]=Mo,_["Wh"]=Wh,_["S"]=S,_["aG"]=aG,_["aN"]=aN,
    _["gate"]=List::create(_["G"]=gG,_["N"]=gN),_["critic"]=List::create(_["G"]=vG,_["N"]=vN),
    _["xP"]=xP,_["xbar"]=xb,_["xH"]=xH,_["rH"]=rH,_["tr"]=tr,_["th"]=th,_["last"]=last);
  ns["ec"]=ec; ns["xD"]=xD; ns["phase"]=phase; ns["Wd"]=Wd; ns["dm"]=dm; ns["dv"]=dvv; ns["mu"]=mu; ns["td"]=td; ns["tb"]=tb; ns["sF"]=sF; ns["Ct"]=Ct; ns["xT"]=xT; ns["xi"]=xi; ns["mT"]=mT; ns["Mf"]=Mf; ns["Pk"]=Pk; ns["Cn"]=Cn; ns["uT"]=uT; ns["mD"]=mD; ns["mC"]=mC; ns["mI"]=mI; ns["thS"]=thS; ns["thG"]=thG; ns["thV"]=thV; ns["sN"]=sN; ns["mR"]=mR; ns["am"]=am;
  return List::create(_["state"]=ns,_["trials"]=DataFrame::create(_["ctx"]=ctx,_["stim"]=oS,_["action"]=oA,_["correct"]=oC,_["reward"]=oR,_["rep"]=oRep,_["p"]=oP,_["rpe"]=oD,_["cberr"]=oE,_["arousal"]=oAr,_["vstim"]=oV),_["swr"]=oSw,
    _["gate"]=oG,_["preP"]=rPreP,_["postP"]=rPostP,_["preH"]=rPreH,_["postH"]=rPostH);
}
