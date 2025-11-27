/**
 * Lensing.js - Gravitational Lensing Post-Processing Effect
 *
 * Implements the light-bending effect around the black hole.
 * Based on the physics of how light curves around massive objects:
 *
 * Key features:
 * 1. Einstein Ring - Light from behind the black hole bent around it
 * 2. Light deflection proportional to 1/r (distance from center)
 * 3. Multiple images - Light can wrap around multiple times near photon sphere
 * 4. Background distortion - Stars appear displaced/stretched
 *
 * The deflection angle α ≈ 4GM/(rc²) for light passing at distance r
 * We approximate this for real-time rendering while maintaining visual accuracy.
 */

import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export class LensingPass {
    constructor(params) {
        this.params = params;
        this.pass = null;

        this.createLensingPass();
    }

    createLensingPass() {
        const lensingShader = {
            uniforms: {
                tDiffuse: { value: null },
                uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                uBlackHoleScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
                uBlackHoleRadius: { value: 0.05 },
                uPhotonSphereRadius: { value: 0.075 },
                uLensingStrength: { value: 1.0 },
                uSchwarzschildRadius: { value: 0.05 },
                uTime: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;

                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse;
                uniform vec2 uResolution;
                uniform vec2 uBlackHoleScreenPos;
                uniform float uBlackHoleRadius;
                uniform float uPhotonSphereRadius;
                uniform float uLensingStrength;
                uniform float uSchwarzschildRadius;
                uniform float uTime;

                varying vec2 vUv;

                // Constants
                const float PI = 3.14159265359;
                const int NUM_SAMPLES = 1;

                // Attempt to simulate gravitational lensing deflection
                // In reality: θ = 4GM/(rc²), we approximate for visuals
                vec2 calculateDeflection(vec2 uv, vec2 blackHolePos, float strength) {
                    vec2 delta = uv - blackHolePos;

                    // Account for aspect ratio
                    float aspect = uResolution.x / uResolution.y;
                    delta.x *= aspect;

                    float dist = length(delta);

                    // Schwarzschild radius in screen space (approximate)
                    float rs = uSchwarzschildRadius;

                    // No deflection if too far away
                    if (dist > rs * 15.0) {
                        return vec2(0.0);
                    }

                    // Deflection magnitude: stronger closer to black hole
                    // Using a physically-inspired falloff
                    float deflectionMagnitude = strength * rs * rs / (dist * dist + rs * 0.5);

                    // Limit maximum deflection
                    deflectionMagnitude = min(deflectionMagnitude, 0.5);

                    // Direction: toward the black hole, then deflected tangentially
                    vec2 radialDir = normalize(delta);

                    // The deflection bends light around the black hole
                    // Creating a "swirl" effect near the photon sphere
                    float swirl = 0.3 * smoothstep(rs * 3.0, rs * 1.5, dist);
                    vec2 tangentDir = vec2(-radialDir.y, radialDir.x);

                    vec2 deflection = -radialDir * deflectionMagnitude;
                    deflection += tangentDir * deflectionMagnitude * swirl;

                    // Correct for aspect ratio
                    deflection.x /= aspect;

                    return deflection;
                }

                // Create Einstein ring effect
                vec4 sampleWithLensing(vec2 uv, vec2 blackHolePos) {
                    vec2 delta = uv - blackHolePos;
                    float aspect = uResolution.x / uResolution.y;
                    delta.x *= aspect;
                    float dist = length(delta);

                    float rs = uSchwarzschildRadius;

                    // Inside event horizon: complete darkness
                    if (dist < rs * 0.95) {
                        return vec4(0.0, 0.0, 0.0, 1.0);
                    }

                    // Calculate deflected UV
                    vec2 deflection = calculateDeflection(uv, blackHolePos, uLensingStrength);
                    vec2 deflectedUv = uv + deflection;

                    // Clamp to valid UV range
                    deflectedUv = clamp(deflectedUv, 0.0, 1.0);

                    // Sample the scene
                    vec4 color = texture2D(tDiffuse, deflectedUv);

                    // Einstein ring: light from directly behind wraps around
                    // This creates a bright ring at the photon sphere
                    float photonDist = abs(dist - rs * 1.5);
                    float ringIntensity = smoothstep(rs * 0.3, 0.0, photonDist);
                    ringIntensity *= uLensingStrength;

                    // Add secondary ring (light that orbits once)
                    float secondaryDist = abs(dist - rs * 1.2);
                    float secondaryRing = smoothstep(rs * 0.15, 0.0, secondaryDist) * 0.5;

                    // Accumulate light from multiple paths around the black hole
                    // This simulates photons that orbit before escaping
                    if (dist < rs * 2.5 && dist > rs) {
                        // Sample from multiple deflected positions
                        for (int i = 0; i < 3; i++) {
                            float angle = float(i) * PI * 2.0 / 3.0;
                            vec2 rotatedDelta = vec2(
                                delta.x * cos(angle) - delta.y * sin(angle),
                                delta.x * sin(angle) + delta.y * cos(angle)
                            );
                            rotatedDelta.x /= aspect;
                            vec2 samplePos = blackHolePos + rotatedDelta * 3.0;
                            samplePos = clamp(samplePos, 0.0, 1.0);

                            vec4 bentLight = texture2D(tDiffuse, samplePos);
                            float contribution = (ringIntensity + secondaryRing) * 0.15;
                            color.rgb += bentLight.rgb * contribution;
                        }
                    }

                    // Subtle edge darkening near event horizon (gravitational redshift)
                    float redshiftFactor = smoothstep(rs, rs * 2.0, dist);
                    color.rgb *= mix(0.3, 1.0, redshiftFactor);

                    return color;
                }

                void main() {
                    vec4 color = sampleWithLensing(vUv, uBlackHoleScreenPos);

                    // Very subtle chromatic aberration near the black hole
                    vec2 delta = vUv - uBlackHoleScreenPos;
                    float aspect = uResolution.x / uResolution.y;
                    delta.x *= aspect;
                    float dist = length(delta);
                    float rs = uSchwarzschildRadius;

                    if (dist < rs * 5.0 && dist > rs) {
                        float chromaticStrength = 0.002 * (1.0 - dist / (rs * 5.0));
                        vec2 redOffset = normalize(delta) * chromaticStrength;
                        redOffset.x /= aspect;

                        vec2 deflection = calculateDeflection(vUv, uBlackHoleScreenPos, uLensingStrength);
                        vec2 redUv = clamp(vUv + deflection + redOffset, 0.0, 1.0);
                        vec2 blueUv = clamp(vUv + deflection - redOffset, 0.0, 1.0);

                        color.r = texture2D(tDiffuse, redUv).r;
                        color.b = texture2D(tDiffuse, blueUv).b;
                    }

                    gl_FragColor = color;
                }
            `
        };

        this.pass = new ShaderPass(lensingShader);
        this.pass.enabled = true;
    }

    update(elapsedTime, camera, params) {
        // Update time
        this.pass.uniforms.uTime.value = elapsedTime;
        this.pass.uniforms.uLensingStrength.value = params.lensingStrength;

        // Calculate black hole screen position
        const blackHolePos = new THREE.Vector3(0, 0, 0);
        const screenPos = blackHolePos.clone().project(camera);

        // Convert from NDC (-1 to 1) to UV (0 to 1)
        const screenUV = new THREE.Vector2(
            (screenPos.x + 1) / 2,
            (screenPos.y + 1) / 2
        );

        this.pass.uniforms.uBlackHoleScreenPos.value.copy(screenUV);

        // Calculate screen-space radius of the black hole
        // This is an approximation based on distance
        const cameraDistance = camera.position.length();
        const schwarzschildRadius = params.schwarzschildRadius;

        // Approximate screen-space radius
        const fov = camera.fov * Math.PI / 180;
        const screenHeight = 2 * cameraDistance * Math.tan(fov / 2);
        const screenRadius = schwarzschildRadius / screenHeight;

        this.pass.uniforms.uSchwarzschildRadius.value = screenRadius;
        this.pass.uniforms.uBlackHoleRadius.value = screenRadius;
        this.pass.uniforms.uPhotonSphereRadius.value = screenRadius * 1.5;

        // Check if black hole is behind camera
        if (screenPos.z > 1) {
            this.pass.uniforms.uLensingStrength.value = 0;
        }
    }

    updateResolution(width, height) {
        this.pass.uniforms.uResolution.value.set(width, height);
    }

    dispose() {
        // ShaderPass doesn't have a dispose method, but we can clean up uniforms
        this.pass.uniforms.tDiffuse.value = null;
    }
}
