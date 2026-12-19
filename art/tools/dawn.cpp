// Deterministic two-bounce diffuse probe bake. The first angular moment
// encodes the dominant direction, including light reflected up from the jade.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <string>
using namespace std;
struct V {
    float x,y,z;
    float operator[](int i)const{return i==0?x:i==1?y:z;}
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
    V operator*(float k)const{return {x*k,y*k,z*k};}
    float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
    V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    V unit()const{return *this*(1/sqrtf(max(1.e-30f,dot(*this))));}
    V limit(float v)const{return {min(x,v),min(y,v),min(z,v)};}
    float luma()const{return .213f*x+.715f*y+.072f*z;}
};
struct Sample { V a,b,c,albedo; float lamp; };
struct Triangle { V a,e,f,albedo,n,center; float lamp; };
struct Bounds {
    V lo={1e5,1e5,1e5},hi={-1e5,-1e5,-1e5};
    void add(V p){
        lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};
        hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};
    }
    float entry(V o,V inv)const{
        V a=(lo-o)*inv,b=(hi-o)*inv;
        float l=max(max(min(a.x,b.x),min(a.y,b.y)),max(.001f,min(a.z,b.z)));
        float h=min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z));
        return h>=l?l:1e6f;
    }
};
struct Node {Bounds box;int left,right,start,count;};
vector<Node> nodes;
vector<Triangle> triangles;
int build(int l,int r){
    int id=nodes.size();
    nodes.emplace_back();
    Bounds box,centers;
    for(int i=l;i<r;i++){
        auto &t=triangles[i];
        box.add(t.a);box.add(t.a+t.e);box.add(t.a+t.f);centers.add(t.center);
    }
    if(r-l<=6)nodes[id]={box,0,0,l,r-l};
    else {
        V span=centers.hi-centers.lo;
        int d=span.x>span.y?0:1;
        if(span.z>span[d])d=2;
        int m=(l+r)/2;
        auto begin=triangles.begin();
        nth_element(begin+l,begin+m,begin+r,[d](const auto &a,const auto &b){return a.center[d]<b.center[d];});
        int a=build(l,m),b=build(m,r);
        nodes[id]={box,a,b,0,0};
    }
    return id;
}
struct Hit {float dist=94;int id=-1;};
Hit trace(V o,V d,bool shadow=false){
    int stack[48]={},size=1;
    auto reciprocal=[](float x){return fabsf(x)<1.e-20f?copysignf(1.e20f,x):1.f/x;};
    V inv={reciprocal(d.x),reciprocal(d.y),reciprocal(d.z)};
    Hit hit;
    while(size){
        auto &node=nodes[stack[--size]];
        if(node.count){
            for(int j=node.start;j<node.start+node.count;j++){
                const auto &t=triangles[j];
                V p=d.cross(t.f),s=o-t.a;
                float det=t.e.dot(p);
                if(fabsf(det)<1.e-10f)continue;
                float u=s.dot(p)/det;
                if(u<0||u>1)continue;
                V q=s.cross(t.e);
                float v=d.dot(q)/det;
                if(v<0||v+u>1)continue;
                float dist=q.dot(t.f)/det;
                if(dist>.001f&&dist<hit.dist){
                    hit={dist,j};
                    if(shadow)return hit;
                }
            }
        }else{
            int a=node.left,b=node.right;
            float x=nodes[a].box.entry(o,inv),y=nodes[b].box.entry(o,inv);
            if(x<y){swap(a,b);swap(x,y);}
            if(x<hit.dist)stack[size++]=a;
            if(y<hit.dist)stack[size++]=b;
        }
    }
    return hit;
}
V sun;
struct Random {
    uint32_t state;
    float next(){state=1664525u*state+1013904223u;return (state>>8)*(1.f/16777216.f);}
    V sphere(){
        float y=2*next()-1,a=6.2831853f*next(),r=sqrtf(1-y*y);
        return {r*cosf(a),y,r*sinf(a)};
    }
};
V incoming(V o,V d,Random &rng,int depth,float &sky){
    auto hit=trace(o,d);
    if(hit.id<0){
        if(!depth)sky++;
        float band=expf(-fabsf(d.y)*4);
        V base=d.y<0?V{.83,.65,.59}:V{.32,.54,1.04};
        return base+V{.49,.29,.14}*band+V{1.1,.55,.21}*powf(max(0.f,sun.dot(d)),9.f);
    }
    const auto &t=triangles[hit.id];
    V n=t.n*(t.n.dot(d)>0?-1.f:1.f),p=o+d*hit.dist+n*.003f;
    V s=(sun+rng.sphere()*.044f).unit();
    float cosTheta=n.dot(s);
    V light={};
    if(cosTheta>0&&trace(p,s,true).id<0)light=V{1.92,1.31,.74}*cosTheta;
    // Adding a unit sphere direction to the normal samples a cosine hemisphere.
    if(depth<2)light=light+incoming(p,(n+rng.sphere()).unit(),rng,depth+1,sky);
    return t.albedo*light+V{1.6,.67,.13}*t.lamp;
}
uint8_t pack(float x){return lroundf(clamp(x,0.f,1.f)*255);}
int main(int argc,char **argv){
    if(argc!=6)return 1;
    sun={stof(argv[3]),stof(argv[4]),stof(argv[5])};
    FILE *file=fopen(argv[1],"rb");
    if(!file)return 1;
    Sample s;
    while(fread(&s,sizeof s,1,file)){
        V e=s.b-s.a,f=s.c-s.a;
        triangles.push_back({s.a,e,f,s.albedo.limit(.88f),e.cross(f).unit(),(s.a+s.b+s.c)*(1.f/3),s.lamp});
    }
    fclose(file);
    if(triangles.empty())return 1;
    build(0,triangles.size());
    constexpr int X=31,Y=7,Z=79,N=X*Y*Z,RAYS=256;
    printf("%zu triangles, %d probes, %d primary rays\n",triangles.size(),N,N*RAYS);
    fflush(stdout);
    vector<uint8_t> bytes(N*8);
    #ifdef _OPENMP
    #pragma omp parallel for schedule(dynamic,32)
    #endif
    for(int i=0;i<N;i++){
        float x=i%X-15,z=i/(X*Y)-42;
        float floor=clamp(-.4f*z,0.f,9.6f)+clamp(-.6f*(z+24),0.f,2.4f);
        V origin={x,floor+.32f+(i/X%Y)*1.6f,z};
        Random rng={uint32_t(i*856739u+5309)};
        V sum={},moment={};
        float visible=0,sky=0,offset=rng.next()*6.2831853f;
        for(int j=0;j<RAYS;j++){
            float y=2*(j+.5f)/RAYS-1,r=sqrtf(1-y*y),a=offset+j*2.39996323f;
            V d={r*sinf(a),y,r*cosf(a)};
            V radiance=incoming(origin,d,rng,0,sky).limit(3.8f);
            sum=sum+radiance;moment=moment+d*radiance.luma();
        }
        for(int j=0;j<16;j++)visible+=trace(origin,(sun+rng.sphere()*.052f).unit(),true).id<0;
        for(int k=0;k<3;k++){
            bytes[4*i+k]=pack(sum[k]/(RAYS*1.6f));
            bytes[4*(i+N)+k]=pack(.5f+.5f*moment[k]/max(.0001f,sum.luma()));
        }
        bytes[4*i+3]=pack(visible/16);
        bytes[4*(i+N)+3]=pack(sky/RAYS);
    }
    file=fopen(argv[2],"wb");
    if(!file||fwrite(bytes.data(),1,bytes.size(),file)!=bytes.size())return 1;
    return fclose(file);
}
