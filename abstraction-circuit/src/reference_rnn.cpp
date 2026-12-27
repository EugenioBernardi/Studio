// REFERENCE ONLY: vanilla tanh RNN trained by backpropagation through time (Adam) with the correct action as target. Not part of the circuit.
#include <Rcpp.h>
#include <random>
using namespace Rcpp; typedef std::vector<double> vd;
struct Par { vd w,g,m,v; Par(int n):w(n),g(n,0),m(n,0),v(n,0){} void step(double lr,int t){ double a=lr*std::sqrt(1-std::pow(.999,t))/(1-std::pow(.9,t)); for(size_t i=0;i<w.size();i++){ m[i]=.9*m[i]+.1*g[i]; v[i]=.999*v[i]+.001*g[i]*g[i]; w[i]-=a*m[i]/(std::sqrt(v[i])+1e-8); g[i]=0; } } };
// input: stimulus (4), previous stimulus (4), previous action (2), previous outcome: reward, none, time-out (3). Never the context.
// [[Rcpp::export]]
List rnn_reference(IntegerVector ctx, IntegerVector stim, NumericMatrix act, NumericMatrix val, int n, int bptt, double lr, int seed) {
  std::mt19937 rg(seed); std::normal_distribution<double> N(0,1); std::uniform_real_distribution<double> U(0,1); const int M=13,T=ctx.size();
  Par W(n*n),V(n*M),b(n),o(n+1); for(auto&z:W.w) z=N(rg)/std::sqrt(n); for(auto&z:V.w) z=N(rg)*.5; for(auto&z:o.w) z=N(rg)*.1;
  std::vector<vd> H(bptt+1,vd(n,0)),X(bptt,vd(M,0)); vd dl(bptt),x(M,0); IntegerVector oS(T),oC(T),oR(T); int rep=-1,k=0,upd=0;
  for(int t=0;t<T;t++){ int s= rep>=0?rep:stim[t]; oR[t]=rep>=0; for(int j=0;j<4;j++) x[j]=(j==s); X[k]=x;
    for(int i=0;i<n;i++){ double z=b.w[i]; for(int j=0;j<n;j++) z+=W.w[i+n*j]*H[k][j]; for(int j=0;j<M;j++) z+=V.w[i+n*j]*x[j]; H[k+1][i]=std::tanh(z); }
    double L=o.w[n]; for(int i=0;i<n;i++) L+=o.w[i]*H[k+1][i]; double p=1/(1+std::exp(-L)); int a=U(rg)<p, y=(int)act(s,ctx[t]); bool ok=a==y, rw=ok&&val(s,ctx[t])>0; dl[k]=p-y; oS[t]=s; oC[t]=ok;
    std::fill(x.begin(),x.end(),0.0); x[4+s]=1; x[8+a]=1; x[10+(rw?0:ok?1:2)]=1; rep=(!ok&&val(s,ctx[t])==0)?s:-1; k++;
    if(k==bptt){ vd d(n,0); for(int q=bptt-1;q>=0;q--){ for(int i=0;i<n;i++){ d[i]+=dl[q]*o.w[i]; o.g[i]+=dl[q]*H[q+1][i]/bptt; } o.g[n]+=dl[q]/bptt; vd e(n); for(int i=0;i<n;i++) e[i]=d[i]*(1-H[q+1][i]*H[q+1][i]);
        vd c(n,0); for(int j=0;j<n;j++) for(int i=0;i<n;i++){ W.g[i+n*j]+=e[i]*H[q][j]/bptt; c[j]+=W.w[i+n*j]*e[i]; } for(int j=0;j<M;j++) if(X[q][j]!=0) for(int i=0;i<n;i++) V.g[i+n*j]+=e[i]*X[q][j]/bptt; for(int i=0;i<n;i++) b.g[i]+=e[i]/bptt; d=c; }
      double g2=0; for(Par*P:{&W,&V,&b,&o}) for(double z:P->g) g2+=z*z; if(g2>1){ double f=1/std::sqrt(g2); for(Par*P:{&W,&V,&b,&o}) for(auto&z:P->g) z*=f; } upd++; for(Par*P:{&W,&V,&b,&o}) P->step(lr,upd); H[0]=H[bptt]; k=0; } }
  return List::create(_["stim"]=oS,_["correct"]=oC,_["rep"]=oR); }
