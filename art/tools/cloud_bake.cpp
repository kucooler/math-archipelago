// Offline 3D cloud density, Beer-Lambert integration & self-shadow atlas.
// g++ -std=c++17 -O3 -fopenmp cloud_bake.cpp -o bake
// ./bake | ffmpeg -f rawvideo -pixel_format rgba -video_size 1536x640 -i - -frames:v 1 -quality 92 cloud.webp
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
constexpr int W=512,H=320,N=64;
unsigned char image[H*2][W*3][4];
float table[N*N*N];
struct V{
 float x,y,z;
 V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
 V operator*(float k) const {return {x*k,y*k,z*k};}
 float l2()const{return x*x+y*y+z*z;}
};
float sat(float x){return clamp(x,0.f,1.f);}
float smooth(float x){return x*x*(3-2*x);}
float noise(V p){
 int x=floor(p.x),y=floor(p.y),z=floor(p.z);
 float u=smooth(p.x-x),v=smooth(p.y-y),w=smooth(p.z-z);
 auto at=[&](int j,int k){int o=((j&63)<<6)+((k&63)<<12);float a=table[o+(x&63)];return a+(table[o+((x+1)&63)]-a)*u;};
 return (at(y,z)*(1-v)+at(y+1,z)*v)*(1-w)+(at(y,z+1)*(1-v)+at(y+1,z+1)*v)*w;
}
struct Puff{V p;float size;};
int main(){
 mt19937 mt(102);
 auto rnd=[&](){return float(mt())/mt.max();};
 for(float &f:table)f=rnd();
 for(int tile=0;tile<6;tile++){
  Puff puffs[21];
  for(int j=0;j<21;j++){
   float u=j<7?(j-3)/3.f:(rnd()*2-1);
   float r=(.23f+.32f*(1-abs(u)))*(.6f+rnd()*.39f);
   puffs[j]={{1.12f*u,-.22f+(1-abs(u))*(rnd()*.61f-(tile==5?.26f:0)),rnd()*.52f-.26f},r};
  }
  auto density=[&](V p,int quality){
   float d=-1;
   for(auto &s:puffs)d=max(d,s.size-sqrtf((p-s.p).l2()));
   if(d<-.25f)return 0.f;
   V q=p*5+V{tile*13.f,3,4};
   float f=.245f,grain=0;
   for(int i=0;i<quality;i++){
    grain+=f*(.5f-abs(noise(q)-.47f)*1.8f);
    q=q*2.084f+V{2.2f,17.3f,1.4f};f*=.54f;
   }
   return sat((d+grain-.065f)*7)*smooth(sat((p.y+.84f)*4))*smooth(sat((1-abs(p.y))*6))*smooth(sat((1.6f-abs(p.x))*5));
  };
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
   V rgb{0,0,0};float trans=1;
   unsigned v=(j*W+i)*196314165u+907633515u;
   for(float z=.95f+float(v&1023)/1024*.032f;z>-.94f&&trans>.013f;z-=.032f){
    V p{(i-W*.5f)/160,(H*.5f-j)/160,z};
    float d=density(p,6);
    if(d<=0)continue;
    float light=0,ds=.035f,t=.018f;
    for(int k=0;k<7;k++){light+=density(p+V{-.75f,.53f,-.39f}*t,3)*ds;t+=ds;ds*=1.47f;}
    float h=sat((p.y+.5f)*.89f);
    V ambient=V{.32f,.36f,.58f}*(1-h)+V{.71f,.697f,.875f}*h;
    V col=ambient+V{.64f,.464f,.24f}*(.22f*expf(-1.4f*light)+.78f*expf(-6.4f*light));
    float a=1-expf(-d*.45f);
    rgb=rgb+col*(a*trans);trans*=1-a;
   }
   float alpha=1-trans;
   auto px=image[j+H*(tile/3)][i+W*(tile%3)];
   float scale=1/max(.00001f,alpha);
   px[0]=255*sat(rgb.x*scale);px[1]=255*sat(rgb.y*scale);px[2]=255*sat(rgb.z*scale);px[3]=255*alpha;
  }
 }
 fwrite(image,1,sizeof image,stdout);
}
