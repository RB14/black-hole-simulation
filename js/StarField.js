/**
 * StarField.js - Background Star Particles
 *
 * Creates a realistic star field background that will be affected
 * by the gravitational lensing effect. Stars are distributed in
 * a spherical shell around the scene.
 */

import * as THREE from 'three';

export class StarField {
    constructor(params) {
        this.params = params;
        this.particles = null;

        this.createStarField();
    }

    createStarField() {
        const count = this.params.starCount;
        const radius = this.params.starFieldRadius;

        // Create geometry with positions, colors, and sizes
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const twinklePhases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;

            // Distribute stars in a spherical shell
            // More stars further away for depth
            const r = radius * (0.3 + Math.random() * 0.7);
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = r * Math.cos(phi);

            // Star colors - realistic distribution
            // Most stars are white/yellow, some are blue (hot) or red (cool)
            const starType = Math.random();
            let color;

            if (starType < 0.6) {
                // White/yellow main sequence
                color = new THREE.Color().setHSL(0.12, 0.1 + Math.random() * 0.2, 0.8 + Math.random() * 0.2);
            } else if (starType < 0.8) {
                // Blue hot stars
                color = new THREE.Color().setHSL(0.6, 0.5 + Math.random() * 0.3, 0.7 + Math.random() * 0.3);
            } else if (starType < 0.95) {
                // Orange/red cool stars
                color = new THREE.Color().setHSL(0.05 + Math.random() * 0.05, 0.6, 0.6 + Math.random() * 0.2);
            } else {
                // Bright white giants
                color = new THREE.Color().setHSL(0.15, 0.05, 0.95);
            }

            colors[i3] = color.r;
            colors[i3 + 1] = color.g;
            colors[i3 + 2] = color.b;

            // Star sizes - logarithmic distribution (few big, many small)
            const sizeRand = Math.random();
            if (sizeRand < 0.8) {
                sizes[i] = 0.5 + Math.random() * 1.0; // Small stars
            } else if (sizeRand < 0.95) {
                sizes[i] = 1.5 + Math.random() * 1.5; // Medium stars
            } else {
                sizes[i] = 3.0 + Math.random() * 2.0; // Bright stars
            }

            // Random phase for twinkling
            twinklePhases[i] = Math.random() * Math.PI * 2;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('twinklePhase', new THREE.BufferAttribute(twinklePhases, 1));

        // Custom shader material for stars
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
            },
            vertexShader: `
                attribute float size;
                attribute float twinklePhase;

                varying vec3 vColor;
                varying float vTwinkle;

                uniform float uTime;
                uniform float uPixelRatio;

                void main() {
                    vColor = color;

                    // Twinkle effect
                    float twinkle = sin(uTime * 2.0 + twinklePhase) * 0.3 + 0.7;
                    vTwinkle = twinkle;

                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

                    // Size attenuation
                    gl_PointSize = size * uPixelRatio * twinkle * (300.0 / -mvPosition.z);
                    gl_PointSize = clamp(gl_PointSize, 0.5, 15.0);

                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vTwinkle;

                void main() {
                    // Circular point with soft edges
                    vec2 center = gl_PointCoord - 0.5;
                    float dist = length(center);

                    if (dist > 0.5) discard;

                    // Soft glow falloff
                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    alpha *= vTwinkle;

                    // Slight core brightening
                    float core = 1.0 - smoothstep(0.0, 0.2, dist);
                    vec3 finalColor = vColor + vec3(core * 0.3);

                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.particles = new THREE.Points(geometry, material);
        this.particles.name = 'starField';
    }

    update(elapsedTime, params) {
        if (this.particles.material.uniforms) {
            this.particles.material.uniforms.uTime.value = elapsedTime;
        }

        // Very slow rotation of the star field for subtle motion
        this.particles.rotation.y = elapsedTime * 0.002;
    }

    setCount(count) {
        // Would need to recreate the geometry for this
        // For now, just log - full implementation would dispose and recreate
        console.log('Star count change requires recreation:', count);
    }

    dispose() {
        this.particles.geometry.dispose();
        this.particles.material.dispose();
    }
}
