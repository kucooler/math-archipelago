// Offline diffuse transport for the walking surface and a regular 3D probe
// grid. Input: triangle soup from light-scene.mjs, linear albedo, Y up.
// Embree 4.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <embree4/rtcore.h>
#include <vector>
struct Vec {
  float x, y, z;
  Vec operator+(Vec a) const { return {x + a.x, y + a.y, z + a.z}; }
  Vec operator-(Vec a) const { return {x - a.x, y - a.y, z - a.z}; }
  Vec operator*(Vec a) const { return {x * a.x, y * a.y, z * a.z}; }
  Vec operator*(float a) const { return {x * a, y * a, z * a}; }
};
float dot(Vec a, Vec b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
Vec unit(Vec a) { return a * (1.f / sqrtf(std::max(.0000001f, dot(a, a)))); }
struct Tri {
  Vec p[3], albedo;
  float type;
};
std::vector<Tri> faces;
RTCScene scene;
struct Sampler {
  uint32_t key;
  float next() {
    key ^= key << 13;
    key ^= key >> 17;
    key ^= key << 5;
    return (key >> 8) * (1.f / 16777216);
  }
  Vec sphere() {
    float a = 6.2831853f * next(), y = 2 * next() - 1,
          r = sqrtf(std::max(0.f, 1 - y * y));
    return {r * sinf(a), y, r * cosf(a)};
  }
};
constexpr Vec up = {0, 1, 0}, sky = {.413f, .515f, .685f},
              sun = {1.06f, .918f, .715f};
const Vec axis = unit({9, 16, 7});
int cast(Vec p, Vec d, Vec &q, Vec &n) {
  RTCRayHit h{};
  h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
  h.ray.org_x = p.x;
  h.ray.org_y = p.y;
  h.ray.org_z = p.z;
  h.ray.dir_x = d.x;
  h.ray.dir_y = d.y;
  h.ray.dir_z = d.z;
  h.ray.tnear = .006f;
  h.ray.tfar = 44;
  h.ray.mask = ~0u;
  rtcIntersect1(scene, &h);
  if (h.hit.geomID == RTC_INVALID_GEOMETRY_ID)
    return -1;
  q = p + d * h.ray.tfar;
  n = unit({h.hit.Ng_x, h.hit.Ng_y, h.hit.Ng_z});
  if (dot(d, n) > 0)
    n = n * (-1);
  return h.hit.primID;
}
float visibility(Vec p, Vec d) {
  Vec q, n;
  int id = cast(p, d, q, n);
  if (id < 0)
    return 1;
  return faces[id].type == 2 ? .225f : 0;
}
Vec indirect(Vec p, Vec d, Sampler &rng) {
  Vec result{}, throughput{1, 1, 1};
  for (int level = 0; level <= 2; level++) {
    Vec q, n;
    int ix = cast(p, d, q, n);
    if (ix < 0)
      return result + throughput * sky * (.829f + .228f * d.y);
    p = q + n * .009f;
    throughput = throughput * faces[ix].albedo;
    Vec l = unit(axis + rng.sphere() * .048f);
    float cosine = dot(n, l);
    if (cosine > 0)
      result = result + throughput * sun * (cosine * visibility(p, l));
    d = unit(n + rng.sphere());
  }
  return result;
}
void bake(bool ground, int size, int slices, int samples, const char *name) {
  int length = size * size * slices;
  std::vector<unsigned char> rgb(3 * length);
#pragma omp parallel for schedule(dynamic, 128)
  for (int i = 0; i < length; i++) {
    Sampler rng{uint32_t(i) * 2654435761u + 4813789u};
    float x = 88.f * ((i % size + .5f) / size - .5f),
          z = 88.f * ((i / size % size + .5f) / size - .5f);
    float y =
        ground
            ? .028f + std::min(2.9f, .08f * powf(std::max(-z - 12, 0.f), 1.5f))
            : .12f + i / (size * size) * .8f;
    Vec origin{x, y, z}, sum{};
    for (int s = 0; s < samples; s++) {
      Vec d = ground ? unit(up + rng.sphere()) : rng.sphere();
      sum = sum + indirect(origin, d, rng);
    }
    int shadows = ground ? 12 : 8;
    float direct = 0;
    for (int s = 0; s < shadows; s++) {
      Vec d = unit(axis + rng.sphere() * (ground ? .029f : .096f));
      direct += visibility(origin, d);
    }
    // RGB stores linear diffuse irradiance with headroom for colour bleeding.
    Vec value = sum * (1.f / samples) +
                sun * ((ground ? axis.y : .48f) * direct / shadows);
    int j = 0;
    for (float v : {value.x, value.y, value.z})
      rgb[3 * i + j++] = uint8_t(std::clamp(v * 163.f + .5f, 0.f, 255.f));
  }
  FILE *f = fopen(name, "wb");
  if (!f)
    std::abort();
  fprintf(f, "P6\n%d %d\n255\n", size, size * slices);
  fwrite(rgb.data(), 1, rgb.size(), f);
  fclose(f);
  printf("Baked %s (%d samples per texel)\n", name, samples);
  fflush(stdout);
}
int main() {
  FILE *f = fopen(".run/village.f32", "rb");
  if (!f)
    return 1;
  Tri t;
  while (fread(&t, sizeof(t), 1, f) == 1)
    faces.push_back(t);
  fclose(f);
  if (faces.empty())
    return 1;
  RTCDevice device = rtcNewDevice("threads=4");
  scene = rtcNewScene(device);
  auto g = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
  auto *vertices = (Vec *)rtcSetNewGeometryBuffer(
      g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, 3 * faces.size());
  auto *ids = (unsigned *)rtcSetNewGeometryBuffer(
      g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, faces.size());
  for (size_t i = 0; i < faces.size() * 3; i++) {
    vertices[i] = faces[i / 3].p[i % 3];
    ids[i] = i;
  }
  rtcCommitGeometry(g);
  rtcAttachGeometry(scene, g);
  rtcReleaseGeometry(g);
  rtcCommitScene(scene);
  bake(true, 1280, 1, 48, ".run/bounce.ppm");
  bake(false, 160, 12, 96, ".run/probes.ppm");
  rtcReleaseScene(scene);
  rtcReleaseDevice(device);
}
