/**
 * AccretionDisk.js - Superheated Matter Spiraling Into the Black Hole
 *
 * The accretion disk is the most visually dramatic element, featuring:
 * 1. Temperature gradient - Inner regions are hotter (blue/white), outer regions cooler (red/orange)
 * 2. Doppler beaming - The side moving toward us appears brighter
 * 3. Gravitational redshift - Light loses energy climbing out of the gravity well
 * 4. Animated flow - Matter spirals inward
 * 5. Turbulence and structure - Not perfectly smooth
 *
 * The inner edge is at the ISCO (Innermost Stable Circular Orbit):
 * - For non-rotating (Schwarzschild): ISCO = 3 * Rs (Schwarzschild radius)
 * - For maximally rotating (Kerr): ISCO = 0.5 * Rs to 4.5 * Rs depending on direction
 */

import * as THREE from 'three';

export class AccretionDisk {
    constructor(params) {
        this.params = params;
        this.mesh = null;

        this.createDisk();
    }

    createDisk() {
        // Create a flat ring geometry for the disk
        // Using custom geometry for more control over UVs and vertex attributes
        const innerRadius = this.params.diskInnerRadius;
        const outerRadius = this.params.diskOuterRadius;
        const segments = 256;  // High detail for smooth disk
        const rings = 64;      // Radial subdivisions

        const geometry = this.createDiskGeometry(innerRadius, outerRadius, segments, rings);

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uInnerRadius: { value: innerRadius },
                uOuterRadius: { value: outerRadius },
                uRotationSpeed: { value: this.params.diskRotationSpeed },
                uBrightness: { value: this.params.diskBrightness },
                uTemperature: { value: this.params.diskTemperature },
                uCameraPosition: { value: new THREE.Vector3() },
                uSchwarzschildRadius: { value: this.params.schwarzschildRadius }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vPosition;
                varying vec3 vWorldPosition;
                varying float vRadius;
                varying float vAngle;

                uniform float uTime;
                uniform float uInnerRadius;
                uniform float uOuterRadius;
                uniform float uRotationSpeed;

                // Noise functions for turbulence
                vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

                float snoise(vec2 v) {
                    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                                       -0.577350269189626, 0.024390243902439);
                    vec2 i  = floor(v + dot(v, C.yy));
                    vec2 x0 = v - i + dot(i, C.xx);
                    vec2 i1;
                    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                    vec4 x12 = x0.xyxy + C.xxzz;
                    x12.xy -= i1;
                    i = mod289(i);
                    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                                           + i.x + vec3(0.0, i1.x, 1.0));
                    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
                                           dot(x12.zw, x12.zw)), 0.0);
                    m = m*m;
                    m = m*m;
                    vec3 x = 2.0 * fract(p * C.www) - 1.0;
                    vec3 h = abs(x) - 0.5;
                    vec3 ox = floor(x + 0.5);
                    vec3 a0 = x - ox;
                    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
                    vec3 g;
                    g.x = a0.x * x0.x + h.x * x0.y;
                    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                    return 130.0 * dot(m, g);
                }

                void main() {
                    vUv = uv;
                    vPosition = position;

                    // Calculate radius and angle from center
                    vRadius = length(position.xz);
                    vAngle = atan(position.z, position.x);

                    // Keplerian orbital velocity: faster closer to center
                    // v ∝ 1/sqrt(r)
                    float orbitalSpeed = uRotationSpeed / sqrt(vRadius / uInnerRadius);

                    // Add some vertical displacement for turbulence/thickness
                    float normalizedRadius = (vRadius - uInnerRadius) / (uOuterRadius - uInnerRadius);
                    float turbulence = snoise(vec2(vAngle * 3.0, vRadius * 0.5 + uTime * 0.1)) * 0.3;
                    turbulence *= (1.0 - normalizedRadius); // More turbulence near center

                    vec3 pos = position;
                    pos.y += turbulence * smoothstep(0.0, 0.3, normalizedRadius);

                    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
                    vWorldPosition = worldPosition.xyz;

                    gl_Position = projectionMatrix * viewMatrix * worldPosition;
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uInnerRadius;
                uniform float uOuterRadius;
                uniform float uRotationSpeed;
                uniform float uBrightness;
                uniform float uTemperature;
                uniform vec3 uCameraPosition;
                uniform float uSchwarzschildRadius;

                varying vec2 vUv;
                varying vec3 vPosition;
                varying vec3 vWorldPosition;
                varying float vRadius;
                varying float vAngle;

                // Simplex noise for texture variation
                vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

                float snoise(vec2 v) {
                    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                                       -0.577350269189626, 0.024390243902439);
                    vec2 i  = floor(v + dot(v, C.yy));
                    vec2 x0 = v - i + dot(i, C.xx);
                    vec2 i1;
                    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                    vec4 x12 = x0.xyxy + C.xxzz;
                    x12.xy -= i1;
                    i = mod289(i);
                    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                                           + i.x + vec3(0.0, i1.x, 1.0));
                    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
                                           dot(x12.zw, x12.zw)), 0.0);
                    m = m*m;
                    m = m*m;
                    vec3 x = 2.0 * fract(p * C.www) - 1.0;
                    vec3 h = abs(x) - 0.5;
                    vec3 ox = floor(x + 0.5);
                    vec3 a0 = x - ox;
                    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
                    vec3 g;
                    g.x = a0.x * x0.x + h.x * x0.y;
                    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                    return 130.0 * dot(m, g);
                }

                // Convert temperature to RGB (simplified blackbody)
                vec3 temperatureToColor(float temp) {
                    // temp: 0 = cooler (red), 1 = hotter (blue-white)
                    vec3 cool = vec3(1.0, 0.3, 0.1);    // Red-orange
                    vec3 mid = vec3(1.0, 0.7, 0.3);     // Orange-yellow
                    vec3 hot = vec3(1.0, 0.95, 0.8);    // Yellow-white
                    vec3 veryHot = vec3(0.8, 0.9, 1.0); // Blue-white

                    if (temp < 0.33) {
                        return mix(cool, mid, temp / 0.33);
                    } else if (temp < 0.66) {
                        return mix(mid, hot, (temp - 0.33) / 0.33);
                    } else {
                        return mix(hot, veryHot, (temp - 0.66) / 0.34);
                    }
                }

                void main() {
                    float normalizedRadius = (vRadius - uInnerRadius) / (uOuterRadius - uInnerRadius);
                    normalizedRadius = clamp(normalizedRadius, 0.0, 1.0);

                    // Keplerian velocity for Doppler calculation
                    float orbitalSpeed = uRotationSpeed / sqrt(vRadius / uInnerRadius);

                    // Direction of motion (tangent to circle, counterclockwise)
                    vec3 velocityDir = normalize(vec3(-sin(vAngle), 0.0, cos(vAngle)));

                    // View direction
                    vec3 viewDir = normalize(uCameraPosition - vWorldPosition);

                    // Doppler factor: approaching = brighter, receding = dimmer
                    // Relativistic Doppler: D = 1 / (gamma * (1 - v*cos(theta)/c))
                    // Simplified for visual effect
                    float dopplerCosine = dot(velocityDir, viewDir);
                    float dopplerFactor = 1.0 + dopplerCosine * orbitalSpeed * 2.0;
                    dopplerFactor = clamp(dopplerFactor, 0.3, 3.0);

                    // Gravitational redshift: light loses energy escaping gravity well
                    // More pronounced closer to the black hole
                    float gravitationalRedshift = 1.0 - 0.3 * (1.0 - normalizedRadius);

                    // Temperature: hotter near center
                    // T ∝ r^(-3/4) for standard thin disk
                    float temperature = pow(1.0 - normalizedRadius * 0.7, 0.75) * uTemperature;

                    // Add noise for texture/turbulence
                    float noiseScale = 5.0;
                    float animatedAngle = vAngle + uTime * orbitalSpeed;

                    float noise1 = snoise(vec2(animatedAngle * noiseScale, vRadius * 0.3)) * 0.5 + 0.5;
                    float noise2 = snoise(vec2(animatedAngle * noiseScale * 2.0, vRadius * 0.6 + uTime * 0.2)) * 0.5 + 0.5;

                    // Spiral arm structure
                    float spiralArms = sin(animatedAngle * 3.0 - vRadius * 0.5 + uTime * 0.5) * 0.5 + 0.5;
                    spiralArms = pow(spiralArms, 0.5);

                    // Combine noise patterns
                    float pattern = mix(noise1, noise2, 0.5) * spiralArms;
                    pattern = 0.5 + pattern * 0.5;

                    // Base color from temperature
                    vec3 baseColor = temperatureToColor(temperature);

                    // Apply Doppler shift to color (blue shift when approaching, red when receding)
                    vec3 dopplerColor = baseColor;
                    if (dopplerCosine > 0.0) {
                        // Approaching: blue shift
                        dopplerColor = mix(baseColor, vec3(0.8, 0.9, 1.0), dopplerCosine * 0.3);
                    } else {
                        // Receding: red shift
                        dopplerColor = mix(baseColor, vec3(1.0, 0.5, 0.2), -dopplerCosine * 0.3);
                    }

                    // Intensity based on all factors
                    float intensity = uBrightness;
                    intensity *= dopplerFactor;
                    intensity *= gravitationalRedshift;
                    intensity *= pattern;

                    // Edge falloff for soft edges
                    float innerFalloff = smoothstep(0.0, 0.15, normalizedRadius);
                    float outerFalloff = smoothstep(1.0, 0.7, normalizedRadius);
                    intensity *= innerFalloff * outerFalloff;

                    // Final color
                    vec3 finalColor = dopplerColor * intensity;

                    // Add subtle glow/emission
                    finalColor += baseColor * 0.1 * innerFalloff;

                    // Alpha for blending
                    float alpha = intensity * innerFalloff * outerFalloff;
                    alpha = clamp(alpha, 0.0, 1.0);

                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.name = 'accretionDisk';

        // Slight tilt for more interesting view
        this.mesh.rotation.x = -Math.PI * 0.02;
    }

    createDiskGeometry(innerRadius, outerRadius, segments, rings) {
        const geometry = new THREE.BufferGeometry();

        const vertices = [];
        const uvs = [];
        const indices = [];

        // Generate vertices
        for (let r = 0; r <= rings; r++) {
            const radius = innerRadius + (outerRadius - innerRadius) * (r / rings);
            const v = r / rings;

            for (let s = 0; s <= segments; s++) {
                const theta = (s / segments) * Math.PI * 2;
                const u = s / segments;

                const x = radius * Math.cos(theta);
                const z = radius * Math.sin(theta);
                const y = 0;

                vertices.push(x, y, z);
                uvs.push(u, v);
            }
        }

        // Generate indices
        for (let r = 0; r < rings; r++) {
            for (let s = 0; s < segments; s++) {
                const a = r * (segments + 1) + s;
                const b = a + segments + 1;
                const c = a + 1;
                const d = b + 1;

                indices.push(a, b, c);
                indices.push(c, b, d);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        return geometry;
    }

    update(elapsedTime, params) {
        if (this.mesh.material.uniforms) {
            this.mesh.material.uniforms.uTime.value = elapsedTime;
            this.mesh.material.uniforms.uRotationSpeed.value = params.diskRotationSpeed;
            this.mesh.material.uniforms.uBrightness.value = params.diskBrightness;
            this.mesh.material.uniforms.uTemperature.value = params.diskTemperature;
            this.mesh.material.uniforms.uSchwarzschildRadius.value = params.schwarzschildRadius;
        }
    }

    updateCameraPosition(cameraPosition) {
        if (this.mesh.material.uniforms) {
            this.mesh.material.uniforms.uCameraPosition.value.copy(cameraPosition);
        }
    }

    updateGeometry(params) {
        // Recreate geometry with new dimensions if needed
        const newInner = params.schwarzschildRadius * 1.5; // ISCO
        const newOuter = params.schwarzschildRadius * 5;

        this.mesh.geometry.dispose();
        this.mesh.geometry = this.createDiskGeometry(newInner, newOuter, 256, 64);

        this.mesh.material.uniforms.uInnerRadius.value = newInner;
        this.mesh.material.uniforms.uOuterRadius.value = newOuter;
    }

    dispose() {
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}
