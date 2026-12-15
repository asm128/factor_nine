#if defined(LLC_PLANETARY_SKY_VERTEX) || defined(LLC_PLANETARY_SKY_FRAGMENT)
precision highp int;
uint starNoiseHash(ivec2 pixel, uint seed, uint tick) {
    uint value = uint(pixel.x) * 1973u + uint(pixel.y) * 9277u + seed * 26699u + tick * 31847u;
    value ^= value >> 16;
    value *= 2246822519u;
    value ^= value >> 13;
    value *= 3266489917u;
    value ^= value >> 16;
    return value;
}
float starNoiseValue(ivec2 pixel, uint seed, uint tick) {
    return float(starNoiseHash(pixel, seed, tick) & 0x00ffffffu) * (1.0 / 16777216.0);
}
#endif

#if defined(LLC_PLANETARY_SKY_VERTEX)
precision highp float;

      layout(location=0) in vec4 star;
      uniform mat4 skyView, skyProjection;
      uniform highp float skyTime;
      out mediump vec4 skyColor;
      out mediump float cloudTile;
      out highp float starSeed;
      flat out int starPixelWidth;

      void main() {
        gl_Position = skyProjection * vec4(mat3(skyView) * star.xyz, 1.0);
        gl_Position.z = gl_Position.w;
        bool cloud = star.w < 0.0;
        float style = abs(star.w);
        cloudTile = cloud ? floor(style) - 1.0 : -1.0;
        float tint = cloud ? mod(cloudTile, 3.0) + 1.0 : mod(floor(style), 4.0);
        float seed = fract(style);
        starSeed = seed;
        vec3 hue = tint < 1.0 ? vec3(0.86, 0.92, 1.0)
          : tint < 2.0 ? vec3(1.0, 0.80, 0.67)
          : tint < 3.0 ? vec3(0.72, 0.84, 1.0)
          : vec3(0.86, 0.88, 0.92);
        float flicker = 0.5, colorFlicker = 0.5;
        if(!cloud) {
          uint tick = uint(floor(skyTime * 240.0));
          uint seedBits = uint(seed * 65535.0) + uint(floor(style)) * 65599u;
          flicker = starNoiseValue(ivec2(0), seedBits, tick);
          colorFlicker = starNoiseValue(ivec2(1), seedBits, tick);
        }
        vec3 flickerHue = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.85, 0.72), colorFlicker);
        hue = cloud ? hue : mix(hue, flickerHue, 0.16);
        float shine = seed < 0.90 ? mix(0.02, 0.18, seed / 0.90) * mix(0.75, 1.25, flicker) : mix(0.18, 0.42, flicker);
        skyColor = vec4(hue, cloud ? mix(0.25, 0.40, seed) : shine);
          float pointSize = cloud ? mix(145.0, 245.0, seed) : (seed < 0.90 ? 1.0 : seed < 0.99 ? 2.0 : 3.0) + float(style >= 4.0 && seed > 0.997);
          gl_PointSize = pointSize;
          starPixelWidth = cloud ? 1 : int(pointSize);
      }
    
#elif defined(LLC_PLANETARY_SKY_FRAGMENT)

      precision highp float;
      uniform sampler2D cloudMap;
      uniform highp float skyTime;
      uniform vec2 skyNoiseStrength;
      in mediump vec4 skyColor;
      in mediump float cloudTile;
      in highp float starSeed;
      flat in int starPixelWidth;

      out vec4 fragmentColor;
      void main() {
          float opacity = skyColor.a;
        if(cloudTile >= 0.0) {
          vec2 tile = vec2(mod(cloudTile, 3.0), floor(cloudTile / 3.0));
          vec2 uv = (tile + mix(vec2(0.5 / 24.0), vec2(23.5 / 24.0), gl_PointCoord)) / vec2(3.0, 2.0);
          float smoothNoise = texture(cloudMap, uv).r;
          float randWeight = .5 + .5 * rand(gl_PointCoord);
          float randWave = .5 + .5 * rand(gl_PointCoord * sin(skyTime));
          float radioNoise = 1.0 - step(.2, abs(randWave - randWeight));
          opacity *= smoothNoise * (skyNoiseStrength.x + skyNoiseStrength.y * radioNoise);
          } else {
            vec2 offset = gl_PointCoord - vec2(0.5);
            float border = step(0.001, max(abs(offset.x), abs(offset.y)));
            float corner = step(0.2, abs(offset.x)) * step(0.2, abs(offset.y));
            ivec2 screenPixel = ivec2(gl_FragCoord.xy);
            ivec2 localPixel = min(ivec2(gl_PointCoord * float(starPixelWidth)), ivec2(starPixelWidth - 1));
            int pixelIndex = localPixel.x + localPixel.y * starPixelWidth;
            float pixelNumber = float((pixelIndex * 5) % (starPixelWidth * starPixelWidth));
            uint tick = uint(floor(skyTime * 240.0));
            uint seed = uint(starSeed * 65535.0);
            float pixelNoise = starNoiseValue(screenPixel, seed, tick);
            float starFlicker = 0.55 + 0.90 * starNoiseValue(ivec2(0), seed, tick);
            float pixelBrightness = 0.45 + pixelNumber * 0.025 + pixelNoise * 0.018;
            vec3 starColor = skyColor.rgb * pixelBrightness * starFlicker;
            opacity *= (1.0 - 0.5 * corner) * mix(1.0, 0.5 + pixelNoise, border);
            fragmentColor = vec4(starColor, opacity);
            return;
        }
        fragmentColor = vec4(skyColor.rgb, opacity);
      }
    
#else
#if defined(LLC_PLANETARY_HALO_VERTEX)

      layout(location=0) in vec2 corner;
      uniform mat4 projection;
      uniform vec3 center;
      uniform vec2 radii;
      out mediump vec2 offset;
      void main() {
        offset = corner * radii.y;
        gl_Position = projection * vec4(center + vec3(offset * radii.x, 0.0), 1.0);
        gl_Position.z = 2.0 * gl_Position.z - gl_Position.w;
      }
    
#else

      precision mediump float;
      uniform vec3 tint, lightDirection;
      uniform float solar;
      in mediump vec2 offset;
out vec4 fragmentColor;
      void main() {
        float radius = length(offset);
        float alpha;
        if(solar > 0.5) {
          alpha = 0.47 * exp(-2.1 * max(0.0, radius - 1.0)) * (1.0 - smoothstep(1.4, 3.5, radius));
        } else {
          float rim = smoothstep(0.96, 1.015, radius) * (1.0 - smoothstep(1.015, 1.16, radius));
          float shellDepth = sqrt(max(0.0, 1.16 * 1.16 - radius * radius));
          float surfaceDepth = sqrt(max(0.0, 1.0 - radius * radius));
          float frontDepth = radius < 1.0 ? surfaceDepth : -shellDepth;
          float light = 0.0;
          for(int i = 0; i < 5; ++i) {
            float depth = mix(frontDepth, shellDepth, (float(i) + 0.5) / 5.0);
            vec3 samplePosition = vec3(offset, depth);
            float towardSun = dot(samplePosition, lightDirection);
            float closestSquared = dot(samplePosition, samplePosition) - min(0.0, towardSun) * min(0.0, towardSun);
            float sunlight = towardSun >= 0.0 ? 1.0 : smoothstep(1.0, 1.035, closestSquared);
            float density = exp(-24.0 * max(0.0, length(samplePosition) - 1.0));
            light += sunlight * density;
          }
          alpha = rim * light * (shellDepth - frontDepth) * 0.10;
        }
        fragmentColor = vec4(tint, alpha);
      }
    
#endif

#endif
