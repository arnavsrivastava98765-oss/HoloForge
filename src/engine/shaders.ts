import {
  AdditiveBlending,
  Color,
  DoubleSide,
  NormalBlending,
  Plane,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

/**
 * Shared chunk injected into both surface shaders.
 * Keeps the slicer clipping band identical between hologram and heatmap modes.
 */
const SURFACE_COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3  uBaseColor;
  uniform vec3  uEdgeColor;
  uniform float uFresnelPower;
  uniform float uScanDensity;
  uniform float uScanSpeed;
  uniform float uBrushRadius;
  uniform float uBrushActive;
  uniform vec3  uBrushPoint;
  uniform vec3  uBrushColor;
  uniform float uSlicerActive;
  uniform float uSlicerHeight;
  uniform float uBandWidth;
  uniform vec3  uBandColor;
  uniform float uPulse;
  uniform float uDissolve;

  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  varying vec3 vViewDirection;
  varying vec3 vLocalPosition;

  float fresnelTerm(vec3 normal, vec3 viewDir, float power) {
    float ndotv = clamp(dot(normalize(normal), normalize(viewDir)), 0.0, 1.0);
    return pow(max(1.0 - ndotv, 1e-5), power);
  }

  float hash13(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
`;

const SURFACE_VERTEX = /* glsl */ `
  ${SURFACE_COMMON}

  void main() {
    vLocalPosition = position;

    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;

    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(cameraPosition - worldPosition.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

/** Glowing brush ring + slicer band shared by both surface materials. */
const SURFACE_OVERLAYS = /* glsl */ `
  vec3 applyOverlays(vec3 color, inout float alpha) {
    if (uBrushActive > 0.5) {
      float d = distance(vWorldPosition, uBrushPoint);
      float ring = 1.0 - smoothstep(uBrushRadius * 0.82, uBrushRadius, d);
      float inner = 1.0 - smoothstep(uBrushRadius * 0.52, uBrushRadius * 0.78, d);
      float band = clamp(ring - inner, 0.0, 1.0);
      float fill = (1.0 - smoothstep(0.0, uBrushRadius, d)) * 0.16;

      color += uBrushColor * (band * 1.5 + fill) * (0.75 + uPulse * 0.6);
      alpha += (band * 0.42 + fill * 0.3);
    }

    if (uSlicerActive > 0.5) {
      float d = abs(vWorldPosition.y - uSlicerHeight);
      float band = 1.0 - smoothstep(0.0, uBandWidth, d);
      color = mix(color, uBandColor, band * 0.92);
      alpha += band * 0.5;

      float below = step(vWorldPosition.y, uSlicerHeight);
      alpha *= mix(0.08, 1.0, below);
      color *= mix(0.35, 1.0, below);
    }

    return color;
  }
`;

const HOLOGRAM_FRAGMENT = /* glsl */ `
  ${SURFACE_COMMON}
  ${SURFACE_OVERLAYS}

  void main() {
    vec3 normal = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      normal = -normal;
    }

    float fresnel = fresnelTerm(normal, vViewDirection, uFresnelPower);

    float keyLight = clamp(dot(normal, normalize(vec3(0.45, 0.82, 0.36))), 0.0, 1.0);
    float rimLight = clamp(dot(normal, normalize(vec3(-0.6, 0.2, -0.75))), 0.0, 1.0);
    vec3 halfVec = normalize(normalize(vec3(0.42, 0.88, 0.38)) + normalize(vViewDirection));
    float spec = pow(max(dot(normal, halfVec), 0.0), 34.0);

    vec3 chromaticRim = mix(uEdgeColor, vec3(0.49, 0.56, 1.0), pow(fresnel, 1.85) * 0.52);

    vec3 color = uBaseColor * (0.30 + keyLight * 0.58);
    color += chromaticRim * fresnel * 1.28;
    color += uEdgeColor * pow(max(rimLight, 1e-5), 2.5) * 0.24;
    color += vec3(0.75, 0.94, 1.0) * spec * 0.28;

    // Fine topographic CAD iso-contour rings
    float contourWave = abs(fract(vLocalPosition.y * 12.0 + 0.5) - 0.5);
    float contourLine = 1.0 - smoothstep(0.0, 0.045, contourWave);
    color += uEdgeColor * contourLine * 0.085;

    float scan = sin((vWorldPosition.y * uScanDensity) - uTime * uScanSpeed);
    scan = smoothstep(0.55, 1.0, scan);
    color += uEdgeColor * scan * 0.12;

    float sweep = smoothstep(0.985, 1.0, sin(vWorldPosition.y * 1.6 - uTime * 0.85));
    color += mix(uEdgeColor, vec3(0.86, 0.97, 1.0), 0.45) * sweep * 0.55;

    float shimmer = hash13(floor(vWorldPosition * 90.0)) * 0.045;
    color += shimmer * uEdgeColor;

    float alpha = uOpacity + fresnel * 0.5 + scan * 0.05 + contourLine * 0.04;
    color = applyOverlays(color, alpha);

    if (uDissolve > 0.001) {
      float noise = hash13(vLocalPosition * 24.0);
      if (noise < uDissolve) {
        discard;
      }
      float edgeGlow = 1.0 - smoothstep(uDissolve, uDissolve + 0.085, noise);
      float hotEdge = 1.0 - smoothstep(uDissolve, uDissolve + 0.025, noise);
      color += uEdgeColor * edgeGlow * 1.85 + vec3(0.88, 0.98, 1.0) * hotEdge * 1.2;
    }

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const HEATMAP_FRAGMENT = /* glsl */ `
  ${SURFACE_COMMON}
  ${SURFACE_OVERLAYS}

  uniform vec3  uWindDirection;
  uniform float uWindStrength;

  vec3 pressureRamp(float t) {
    vec3 wake      = vec3(0.32, 0.18, 0.78);  // deep indigo
    vec3 violet    = vec3(0.53, 0.36, 1.00);
    vec3 cyan      = vec3(0.00, 0.94, 1.00);
    vec3 emerald   = vec3(0.22, 1.00, 0.78);
    vec3 gold      = vec3(1.00, 0.82, 0.22);
    vec3 orange    = vec3(1.00, 0.46, 0.10);
    vec3 crimson   = vec3(1.00, 0.19, 0.35);

    vec3 color = mix(wake, violet, smoothstep(0.00, 0.16, t));
    color = mix(color, cyan,    smoothstep(0.16, 0.36, t));
    color = mix(color, emerald, smoothstep(0.36, 0.50, t));
    color = mix(color, gold,    smoothstep(0.50, 0.68, t));
    color = mix(color, orange,  smoothstep(0.68, 0.84, t));
    color = mix(color, crimson, smoothstep(0.84, 1.00, t));
    return color;
  }

  void main() {
    vec3 normal = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      normal = -normal;
    }

    float incidence = dot(normal, -normalize(uWindDirection));
    float pressure = incidence * 0.5 + 0.5;
    pressure = mix(0.5, pressure, clamp(uWindStrength, 0.25, 1.6));
    pressure = clamp(pressure, 0.0, 1.0);

    vec3 color = pressureRamp(pressure);

    float fresnel = fresnelTerm(normal, vViewDirection, uFresnelPower);
    color += vec3(1.0) * fresnel * 0.18;

    float isobar = sin(pressure * 42.0 - uTime * 1.6);
    isobar = smoothstep(0.86, 1.0, isobar);
    color += vec3(1.0) * isobar * 0.08;

    float alpha = clamp(0.72 + fresnel * 0.3, 0.0, 1.0);
    color = applyOverlays(color, alpha);

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface SurfaceUniforms {
  uTime: { value: number };
  uOpacity: { value: number };
  uBaseColor: { value: Color };
  uEdgeColor: { value: Color };
  uFresnelPower: { value: number };
  uScanDensity: { value: number };
  uScanSpeed: { value: number };
  uBrushRadius: { value: number };
  uBrushActive: { value: number };
  uBrushPoint: { value: Vector3 };
  uBrushColor: { value: Color };
  uSlicerActive: { value: number };
  uSlicerHeight: { value: number };
  uBandWidth: { value: number };
  uBandColor: { value: Color };
  uPulse: { value: number };
  uDissolve: { value: number };
  uWindDirection: { value: Vector3 };
  uWindStrength: { value: number };
}

function createSurfaceUniforms(): SurfaceUniforms {
  return {
    uTime: { value: 0 },
    uOpacity: { value: 0.46 },
    uBaseColor: { value: new Color("#0a4a63") },
    uEdgeColor: { value: new Color("#00f0ff") },
    uFresnelPower: { value: 2.35 },
    uScanDensity: { value: 26 },
    uScanSpeed: { value: 1.35 },
    uBrushRadius: { value: 0.32 },
    uBrushActive: { value: 0 },
    uBrushPoint: { value: new Vector3() },
    uBrushColor: { value: new Color("#8af7ff") },
    uSlicerActive: { value: 0 },
    uSlicerHeight: { value: 0 },
    uBandWidth: { value: 0.018 },
    uBandColor: { value: new Color("#ff3158") },
    uPulse: { value: 0 },
    uDissolve: { value: 0 },
    uWindDirection: { value: new Vector3(1, 0, 0) },
    uWindStrength: { value: 1 },
  };
}

export interface SurfaceMaterialBundle {
  hologram: ShaderMaterial;
  heatmap: ShaderMaterial;
  uniforms: SurfaceUniforms;
  clippingPlane: Plane;
}

/**
 * Both surface materials share one uniform object, so HUD changes apply
 * instantly regardless of which visual mode is currently bound.
 */
export function createSurfaceMaterials(): SurfaceMaterialBundle {
  const uniforms = createSurfaceUniforms();
  const clippingPlane = new Plane(new Vector3(0, -1, 0), 0);

  const shared = {
    uniforms: uniforms as unknown as Record<string, { value: unknown }>,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
    clipping: true,
  };

  const hologram = new ShaderMaterial({
    ...shared,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: HOLOGRAM_FRAGMENT,
  });
  hologram.name = "holo-surface";

  const heatmap = new ShaderMaterial({
    ...shared,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: HEATMAP_FRAGMENT,
  });
  heatmap.name = "aero-heatmap";

  return { hologram, heatmap, uniforms, clippingPlane };
}

const PARTICLE_VERTEX = /* glsl */ `
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uOpacity;

  attribute float aSpeed;
  attribute float aPressure;
  attribute float aLife;

  varying float vPressure;
  varying float vAlpha;

  vec3 flowRamp(float t) {
    vec3 laminar    = vec3(0.00, 0.86, 1.00);
    vec3 compress   = vec3(1.00, 0.72, 0.20);
    vec3 stagnation = vec3(1.00, 0.24, 0.32);
    vec3 wake       = vec3(0.55, 0.36, 1.00);

    vec3 color = mix(laminar, compress, smoothstep(0.30, 0.62, t));
    color = mix(color, stagnation, smoothstep(0.62, 0.86, t));
    color = mix(color, wake, smoothstep(0.86, 1.00, t));
    return color;
  }

  void main() {
    vPressure = aPressure;

    vec4 viewPosition = viewMatrix * modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    float speedScale = 0.55 + aSpeed * 0.9;
    float perspective = 300.0 / max(1.0, -viewPosition.z);

    gl_PointSize = uSize * speedScale * perspective * uPixelRatio;

    float fadeIn = smoothstep(0.0, 0.12, aLife);
    float fadeOut = 1.0 - smoothstep(0.84, 1.0, aLife);
    vAlpha = uOpacity * fadeIn * fadeOut * (0.4 + aSpeed * 0.75);
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  varying float vPressure;
  varying float vAlpha;

  vec3 flowRamp(float t) {
    vec3 laminar    = vec3(0.00, 0.86, 1.00);
    vec3 compress   = vec3(1.00, 0.72, 0.20);
    vec3 stagnation = vec3(1.00, 0.24, 0.32);
    vec3 wake       = vec3(0.55, 0.36, 1.00);

    vec3 color = mix(laminar, compress, smoothstep(0.30, 0.62, t));
    color = mix(color, stagnation, smoothstep(0.62, 0.86, t));
    color = mix(color, wake, smoothstep(0.86, 1.00, t));
    return color;
  }

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) {
      discard;
    }

    float core = 1.0 - smoothstep(0.0, 0.20, d);
    float glow = 1.0 - smoothstep(0.0, 0.5, d);

    vec3 color = flowRamp(clamp(vPressure, 0.0, 1.0));
    color += vec3(0.92, 0.98, 1.0) * core * 0.72;

    float alpha = vAlpha * (glow * 0.78 + core * 0.95);

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface ParticleUniforms {
  uSize: { value: number };
  uPixelRatio: { value: number };
  uOpacity: { value: number };
}

export interface ParticleMaterialBundle {
  material: ShaderMaterial;
  uniforms: ParticleUniforms;
}

export function createParticleMaterial(
  pixelRatio: number,
): ParticleMaterialBundle {
  const uniforms: ParticleUniforms = {
    uSize: { value: 7.5 },
    uPixelRatio: { value: pixelRatio },
    uOpacity: { value: 0 },
  };

  const material = new ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, { value: unknown }>,
    vertexShader: PARTICLE_VERTEX,
    fragmentShader: PARTICLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  material.name = "airflow-particles";

  return { material, uniforms };
}

const GRID_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const GRID_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3  uColor;
  uniform float uRadius;
  uniform float uRingSpacing;
  uniform float uSpokeCount;
  uniform vec3  uBrushPoint;
  uniform float uBrushActive;

  varying vec2 vUv;
  varying vec3 vWorldPosition;

  void main() {
    vec2 centered = vUv - 0.5;
    float radial = length(centered) * 2.0;
    if (radial > 1.0) {
      discard;
    }

    float angle = length(centered) > 1e-4 ? atan(centered.y, centered.x) : 0.0;
    float dist = radial * uRadius;

    float ringPhase = fract(dist / uRingSpacing - uTime * 0.045);
    float rings = smoothstep(0.93, 1.0, ringPhase) + smoothstep(0.07, 0.0, ringPhase);

    float spokePhase = fract((angle / 6.2831853) * uSpokeCount);
    float spokes = smoothstep(0.985, 1.0, spokePhase) + smoothstep(0.015, 0.0, spokePhase);
    spokes *= smoothstep(0.08, 0.45, radial);

    float cardinalPhase = fract((angle / 6.2831853) * 12.0);
    float cardinals = (smoothstep(0.98, 1.0, cardinalPhase) + smoothstep(0.02, 0.0, cardinalPhase))
      * smoothstep(0.28, 0.34, radial)
      * (1.0 - smoothstep(0.86, 0.94, radial));

    float pulse = smoothstep(0.02, 0.0, abs(fract(dist / uRadius - uTime * 0.1) - 0.5) - 0.48);

    float brushDist = length(vWorldPosition.xz - uBrushPoint.xz);
    float brushBeacon = uBrushActive * (1.0 - smoothstep(0.0, 1.65, brushDist)) * 0.58;

    float strength = rings * 0.52 + spokes * 0.28 + cardinals * 0.35 + pulse * 0.4 + brushBeacon;
    float falloff = 1.0 - smoothstep(0.24, 1.0, radial);

    vec3 color = mix(uColor, vec3(0.75, 0.94, 1.0), clamp(brushBeacon, 0.0, 0.6)) * strength;
    float alpha = strength * falloff * 0.65;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface GridUniforms {
  uTime: { value: number };
  uColor: { value: Color };
  uRadius: { value: number };
  uRingSpacing: { value: number };
  uSpokeCount: { value: number };
  uBrushPoint: { value: Vector3 };
  uBrushActive: { value: number };
}

export function createFloorGridMaterial(): {
  material: ShaderMaterial;
  uniforms: GridUniforms;
} {
  const uniforms: GridUniforms = {
    uTime: { value: 0 },
    uColor: { value: new Color("#38bdf8") },
    uRadius: { value: 14 },
    uRingSpacing: { value: 0.72 },
    uSpokeCount: { value: 48 },
    uBrushPoint: { value: new Vector3() },
    uBrushActive: { value: 0 },
  };

  const material = new ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, { value: unknown }>,
    vertexShader: GRID_VERTEX,
    fragmentShader: GRID_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  material.name = "holo-floor-grid";

  return { material, uniforms };
}

const RETICLE_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RETICLE_FRAGMENT = /* glsl */ `
  uniform vec3  uColor;
  uniform float uTime;
  uniform float uCharge;
  uniform float uActive;

  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - 0.5;
    float radius = length(centered) * 2.0;
    if (radius > 1.0) {
      discard;
    }
    float rawAngle = length(centered) > 1e-4 ? atan(centered.y, centered.x) : 0.0;
    float angle = rawAngle / 6.2831853 + 0.5;

    float ring = smoothstep(0.86, 0.9, radius) - smoothstep(0.96, 1.0, radius);
    float inner = smoothstep(0.1, 0.14, radius) - smoothstep(0.2, 0.24, radius);

    float arcMask = step(angle, uCharge);
    float chargeRing = (smoothstep(0.7, 0.74, radius) - smoothstep(0.82, 0.86, radius)) * arcMask;

    float ticks = step(0.86, fract(angle * 12.0)) * ring;
    float spin = smoothstep(0.985, 1.0, sin(angle * 6.2831853 * 3.0 - uTime * 3.0)) * ring;

    float strength = ring * 0.48 + inner * 0.72 + chargeRing * 1.15 + ticks * 0.35 + spin * 0.55;
    strength *= mix(0.45, 0.95, uActive);

    gl_FragColor = vec4(uColor * clamp(strength, 0.0, 1.2), clamp(strength, 0.0, 0.92));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface ReticleUniforms {
  uColor: { value: Color };
  uTime: { value: number };
  uCharge: { value: number };
  uActive: { value: number };
}

export function createReticleMaterial(color: string): {
  material: ShaderMaterial;
  uniforms: ReticleUniforms;
} {
  const uniforms: ReticleUniforms = {
    uColor: { value: new Color(color) },
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uActive: { value: 0 },
  };

  const material = new ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, { value: unknown }>,
    vertexShader: RETICLE_VERTEX,
    fragmentShader: RETICLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  material.name = "hand-reticle";

  return { material, uniforms };
}

const SYMMETRY_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SYMMETRY_FRAGMENT = /* glsl */ `
  uniform vec3  uColor;
  uniform float uTime;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    vec2 grid = abs(fract(vUv * 18.0) - 0.5);
    float lines = smoothstep(0.46, 0.5, max(grid.x, grid.y));

    float sweep = smoothstep(0.97, 1.0, sin(vUv.y * 10.0 - uTime * 1.2));
    float edgeFade = 1.0 - smoothstep(0.3, 0.5, length(vUv - 0.5));

    float strength = (lines * 0.3 + sweep * 0.5) * edgeFade;

    gl_FragColor = vec4(uColor * strength, strength * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSymmetryPlaneMaterial(): {
  material: ShaderMaterial;
  uniforms: { uColor: { value: Color }; uTime: { value: number }; uOpacity: { value: number } };
} {
  const uniforms = {
    uColor: { value: new Color("#865dff") },
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const material = new ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, { value: unknown }>,
    vertexShader: SYMMETRY_VERTEX,
    fragmentShader: SYMMETRY_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
  material.name = "symmetry-plane";

  return { material, uniforms };
}

export const SHADER_RESOLUTION_HINT = new Vector2(1920, 1080);
