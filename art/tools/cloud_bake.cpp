// Bake 12 independent cumulus volumes. All dimensions are in voxel units.
// R: left skylight, G: overhead bounce, B: rim transmittance, A: opacity.
// Reconstruct varying dawn colours in heaven.js; do not decode this as sRGB.
//
// g++ -O3 -std=c++17 -fopenmp art/tools/cloud_bake.cpp -o /tmp/cloud-bake
// OMP_NUM_THREADS=3 /tmp/cloud-bake | ffmpeg -y -loglevel error -f rawvideo -pixel_format rgba -video_size 2560x960 -i - -frames:v 1 -quality 95 dist/v7/cumulus.webp
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

namespace {
constexpr int W=640,H=320,D=208,N=W*H*D;
unsigned char atlas[H*3][W*4][4];
float lut[64*64*64];
float sat(float x){return std::clamp(x,0.f,1.f);}
float smooth(float x){return x*x*(3-2*x);}
float noise(float x,float y,float z) {
    int i=std::floor(x),j=std::floor(y),k=std::floor(z);
    float a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
    auto row=[&](int v,int w){
        const float* p=lut+((v&63)<<6)+((w&63)<<12);
        return p[i&63]*(1-a)+p[(i+1)&63]*a;
    };
    return (row(j,k)*(1-b)+row(j+1,k)*b)*(1-c)+(row(j,k+1)*(1-b)+row(j+1,k+1)*b)*c;
}
struct Puff {float x,y,z,r;};
constexpr int ix(int x,int y,int z){return x+W*(y+H*z);}
void bake(int tile){
    std::mt19937 rng(374+tile);
    auto random=[&](){return float(rng())/rng.max();};
    const float broad=tile%4==0?.62f:tile%4==1?.79f:1.f;
    std::vector<Puff> shape;
    for(int i=0;i<13;i++){
        float t=(i-6)/6.f;
        float rise=std::max(0.f,1-1.2f*std::abs(t-.17f*std::sin(tile*1.4f)));
        float x=320+t*242;
        float y=204-(random()*.59f+.41f)*rise*113*broad-11*std::sin(t*4+tile);
        float z=110+(random()-.5f)*69;
        float r=(26+45*rise)*(.7f+random()*.39f);
        shape.push_back({x,y,z,r});
        shape.push_back({x+random()*28-14,222+random()*13,70+random()*64,31+27*(1-std::abs(t))});
    }
    for(int i=0;i<26;i++){
        const auto a=shape[i];
        for(int k=0;k<9;k++){
            float v=random()*6.2832f;
            float s=random()*1.74f-.69f;
            float radius=a.r*(.27f+.34f*random());
            float b=a.r-.34f*radius;
            shape.push_back({a.x+b*std::cos(v)*std::cos(s),a.y+b*std::sin(v)*std::cos(s),a.z-b*std::sin(s),radius});
        }
    }
    for(int i=26;i<260;i++){
        const auto a=shape[i];
        for(int k=0;k<6;k++){
            float v=random()*6.2832f;
            float s=random()*2.f-.84f;
            float radius=a.r*(.19f+.37f*random());
            float b=a.r-.62f*radius;
            shape.push_back({a.x+b*std::cos(v)*std::cos(s),a.y+b*std::sin(v)*std::cos(s),a.z-b*std::sin(s),radius});
        }
    }
    std::vector<float> d(N,-14);
    for(const auto& p:shape){
        int r=int(p.r+14);
        for(int z=std::max(0,int(p.z)-r);z<std::min(D,int(p.z)+r+1);z++)
        for(int y=std::max(0,int(p.y)-r);y<std::min(H,int(p.y)+r+1);y++){
            float t=(z-p.z)*(z-p.z)+(y-p.y)*(y-p.y);
            for(int x=std::max(0,int(p.x)-r);x<std::min(W,int(p.x)+r+1);x++){
                float& b=d[ix(x,y,z)];
                b=std::max(b,p.r-std::sqrt(t+(x-p.x)*(x-p.x)));
            }
        }
    }
    #pragma omp parallel for schedule(dynamic,4)
    for(int z=0;z<D;z++)for(int y=0;y<H;y++)for(int x=0;x<W;x++){
        auto& v=d[ix(x,y,z)];
        if(v<-11){v=0;continue;}
        if(v<17){
            float u=x*.056f+4.1f*tile,b=y*.056f+1.53f*tile,c=z*.056f;
            float f=8.9f;
            for(int k=0;k<5;k++){
                v+=f*(noise(u,b,c)-.52f);
                float t=(u+b)*1.46f;
                b=(b-u)*1.46f+7.391f;
                u=c*2.06f+3.625f;c=t;
                f*=.56f;
            }
        }
        float edge=smooth(sat((std::min({x,W-x,y,H-y,z,D-z})-4)*.064f));
        v=smooth(sat((v+4)*.104f))*edge;
    }
    #pragma omp parallel for schedule(dynamic,8)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){
        float r=0,g=0,b=0,t=1;
        for(int z=0;z<D&&t>.004f;z++){
            const float a=d[ix(x,y,z)];
            if(a<.002f)continue;
            float side=0,up=0,back=0;
            for(int i=1,prev=0;i<105;prev=i,i+=i/3+1){
                int delta=i-prev;
                auto tap=[&](int u,int v,int w){
                    return u>=0&&v>=0&&w<D?d[ix(u,v,w)]:0.f;
                };
                side+=delta*tap(x-i,y-i*3/4,z+i/4);
                up+=delta*tap(x,y-i,z);
                back+=delta*tap(x-i/4,y-i,z+i);
            }
            float amount=t*(1-std::exp(-.135f*a));
            r+=amount*(.73f*std::exp(-.086f*side)+.27f*std::exp(-.018f*side));
            g+=amount*std::exp(-.022f*up);
            b+=amount*std::exp(-.12f*back);
            t-=amount;
        }
        auto px=atlas[y+H*(tile/4)][x+W*(tile%4)];
        float inv=1/std::max(1-t,.001f);
        px[0]=std::round(255*sat(r*inv));
        px[1]=std::round(255*sat(g*inv));
        px[2]=std::round(255*sat(b*inv));
        px[3]=std::round(255*(1-t));
    }
    std::fprintf(stderr,"Finished tile %d\n",tile+1);
}
}
int main(){
    std::mt19937 rng(479);
    for(auto& v:lut)v=float(rng())/rng.max();
    for(int i=0;i<12;i++)bake(i);
    return std::fwrite(atlas,1,sizeof atlas,stdout)==sizeof atlas?0:1;
}
