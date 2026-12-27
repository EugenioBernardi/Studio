// Offline copy of the striatal choice and learning rule of circuit2.cpp (homeo=1), for AMENDMENT-11 step 2
#include <Rcpp.h>
#include <algorithm>
using namespace Rcpp;
static inline double sg(int k){int q=k%4;return (q==0||q==3)?1.0:-1.0;}
// [[Rcpp::export]]
List str_replay(NumericMatrix X, IntegerVector y, NumericVector rok, NumericVector v, IntegerVector tr, IntegerVector te, NumericVector w0, NumericVector th0, int passes, double lr, double hebb, double m0, double betaS, int seed){
  const int NE=160,NM=400,KS=40; std::vector<double> w(w0.begin(),w0.end()),th(th0.begin(),th0.end()),h(NM),t(NM),x(NE),S0(NM,0.0),m(NM,0.0);
  for(int k=0;k<NM;k++)for(int i=0;i<NE;i++)S0[k]+=w[i+NE*k]; Function set("set.seed"); set(seed); RNGScope sc;
  auto choose=[&](int n,bool ad){ double q=1e-9; for(int i=0;i<NE;i++){x[i]=X(n,i);q+=x[i]*x[i];} q=1/std::sqrt(q); for(auto&z:x)z*=q;
    for(int k=0;k<NM;k++){double z=0;const double*a=&w[NE*k];for(int i=0;i<NE;i++)z+=a[i]*x[i]; h[k]=z-th[k]; if(ad)th[k]+=.001*(z-th[k]);}
    t=h; std::nth_element(t.begin(),t.begin()+KS,t.end(),std::greater<double>()); double c=std::max(0.0,t[KS]),L=0; for(int k=0;k<NM;k++){h[k]=h[k]>c?h[k]:0;L+=sg(k)*h[k];} return 1/(1+std::exp(-L*betaS/std::sqrt((double)KS))); };
  for(int e=0;e<passes;e++) for(int n:tr){ double p=choose(n,true); int a=R::runif(0,1)<p; bool ok=a==y[n]; double d=(ok?rok[n]:-.5)-v[n];
    double mh=0;int c=0; for(double z:h)if(z>0){mh+=z;c++;} mh/=std::max(1,c);
    for(int k=0;k<NM;k++)if(h[k]>0){ double g=lr*d*(a-p)*sg(k); if(hebb>0)g*=std::pow(h[k]/mh,hebb); if(m0>0){double s=1/(1+m[k]/m0);g*=s;m[k]+=std::fabs(g);} double*b=&w[NE*k],o=0; for(int i=0;i<NE;i++){if(b[i]>0)b[i]=std::max(1e-9,b[i]+g*x[i]);o+=b[i];} o=S0[k]/o; for(int i=0;i<NE;i++)b[i]*=o; } }
  double E=0,G=0; for(int n:te){double p=choose(n,false);double q=y[n]?p:1-p;E+=q;G+=q>.5;} return List::create(_["expected"]=E/te.size(),_["greedy"]=G/te.size()); }
