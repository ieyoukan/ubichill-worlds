import { PlaneGeometry, type Scene, ShaderMaterial, Vector2 } from 'three';
import { place } from './geometry.ts';
import { panorama, stage, stageOrigin } from './layout.ts';

export const landscapeVertex = /* glsl */ `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const landscapeFragment = /* glsl */ `
    varying vec2 vUv;
    uniform float time;
    uniform vec2 panoramaSize;
    uniform vec2 stageOrigin;
    const vec2 size = vec2(1920.0, 1080.0);
    const vec2 moon = vec2(1430.0, 132.0);
    const float shore = 542.0;

    float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
        vec2 id = floor(p);
        vec2 f = fract(p);
        vec2 t = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(id), hash(id + vec2(1,0)), t.x),
                   mix(hash(id + vec2(0,1)), hash(id + 1.0), t.x), t.y);
    }

    float stars(vec2 p, float scale, float threshold) {
        vec2 grid = p / scale;
        vec2 id = floor(grid);
        float brightness = hash(id);
        vec2 center = 0.28 + 0.44 * vec2(hash(id + 3.1), hash(id + 7.4));
        float distancePx = length(fract(grid) - center) * scale;
        float radius = mix(0.7, 2.2, brightness * brightness);
        return step(threshold, brightness) * (1.0 - smoothstep(0.0, radius, distancePx))
            * brightness;
    }

    float ridge(float x, float seed) {
        return 0.60 * noise(vec2(x, seed)) +
               0.27 * noise(vec2(x * 3.17, seed)) +
               0.10 * noise(vec2(x * 8.1, seed)) +
               0.03 * noise(vec2(x * 19.1, seed));
    }

    vec3 mountain(vec3 under, vec2 p, float scale, float seed, float height, float base, vec3 top, vec3 foot) {
        float relief = ridge(p.x / scale, seed);
        float side = pow(abs(p.x / size.x - 0.57) * 1.65, 0.53);
        float peak = base - height * (0.19 + relief) * (0.52 + side * 0.72);
        float fog = smoothstep(peak, shore, p.y);
        float facets = (noise(vec2(p.x / 56.0 - p.y / 44.0, seed)) - 0.5) * 0.045;
        float grain = noise(p * 0.23) * 0.014;
        vec3 rock = mix(top + vec3(facets + grain), foot, fog);
        return mix(under, rock, smoothstep(peak - 1.0, peak + 0.7, p.y));
    }

    vec3 sky(vec2 p) {
        float dusk = smoothstep(0.0, shore, p.y);
        vec3 c = mix(vec3(0.036,0.063,0.133), vec3(0.23,0.29,0.41), pow(dusk, 1.57));
        vec2 glow = (p - vec2(1400.0, 400.0)) / vec2(740.0, 230.0);
        c += exp(-dot(glow, glow) * 1.6) * vec3(0.15,0.064,0.072);
        vec2 band = vec2(p.x * 0.0016, (p.y + p.x * 0.12) * 0.005);
        float haze = noise(band) * noise(band * 3.31);
        c += haze * vec3(0.10,0.11,0.18) * (1.0 - dusk * 0.58);
        c += (stars(p, 19.0, 0.82) * 0.51 + stars(p + 101.0, 9.0, 0.73) * 0.32)
            * vec3(0.69,0.84,1.0) * (1.0 - smoothstep(170.0, 500.0, p.y));
        float d = length(p - moon);
        c += exp(-d * d / 8600.0) * vec3(0.16,0.13,0.11);
        c += exp(-d * d / 23000.0) * vec3(0.044,0.046,0.060);
        float disc = 1.0 - smoothstep(40.0, 41.3, d);
        float detail = noise(p * 0.14) * noise(p * 0.047);
        return mix(c, vec3(1.0,0.92,0.77) - vec3(detail * 0.11), disc);
    }

    vec3 water(vec2 p) {
        float depth = smoothstep(shore, size.y + stageOrigin.y, p.y);
        float wide = noise(vec2(p.x / (104.0 + depth * 200.0) + time * 0.065,
                               p.y / (2.3 + depth * 13.0) + time * 0.21));
        float fine = noise(vec2(p.x / 46.0 - time * 0.09, p.y / 2.8 + time * 0.3));
        vec3 c = mix(vec3(0.15,0.23,0.31), vec3(0.027,0.070,0.111), depth);
        c += (wide * 0.68 + fine * 0.32 - 0.5) * vec3(0.074,0.109,0.15);
        float moonPath = abs(p.x - moon.x + (wide - 0.5) * (48.0 + depth * 180.0));
        float reflection = exp(-moonPath / (24.0 + depth * 55.0))
            * pow(wide, 2.8) * (1.0 - depth * 0.73);
        c += reflection * vec3(0.54,0.37,0.23);
        return c;
    }

    vec3 horizon(vec2 p) {
        vec3 c = sky(p);
        c = mountain(c, p, 314.0, 3.2, 243.0, 506.0, vec3(0.22,0.27,0.40), vec3(0.28,0.34,0.45));
        c = mountain(c, p, 252.0, 8.6, 190.0, 542.0, vec3(0.15,0.22,0.34), vec3(0.22,0.30,0.40));
        return mountain(c, p, 210.0, 6.3, 121.0, 557.0, vec3(0.086,0.15,0.25), vec3(0.16,0.25,0.35));
    }

    void main() {
        vec2 p = vec2(vUv.x, 1.0 - vUv.y) * panoramaSize - stageOrigin;
        float lake = smoothstep(shore - 3.0, shore + 6.0, p.y);
        vec3 c = lake <= 0.0 ? horizon(p) : lake >= 1.0 ? water(p) : mix(horizon(p), water(p), lake);
        c += (hash(floor(p)) - 0.5) * 0.013;
        gl_FragColor = vec4(c, 1.0);
    }
`;

export function addLandscape(scene: Scene) {
    const time = { value: 0 };
    const material = new ShaderMaterial({
        vertexShader: landscapeVertex,
        fragmentShader: landscapeFragment,
        uniforms: {
            time,
            panoramaSize: { value: new Vector2(panorama.width, panorama.height) },
            stageOrigin: { value: new Vector2(stageOrigin.x, stageOrigin.y) },
        },
        depthWrite: false,
    });
    scene.add(
        place(new PlaneGeometry(panorama.width, panorama.height), material, stage.width / 2, stage.height / 2, -180),
    );
    return time;
}
