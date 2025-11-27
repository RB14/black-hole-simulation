/**
 * BlackHole.js - Event Horizon and Photon Sphere
 *
 * The black hole core consists of:
 * 1. Event Horizon - The Schwarzschild radius, completely black sphere
 * 2. Photon Sphere - At 1.5x Schwarzschild radius, subtle glow where photons orbit
 */

import * as THREE from 'three';

export class BlackHole {
    constructor(params) {
        this.group = new THREE.Group();
        this.params = params;

        this.createEventHorizon();
        this.createPhotonSphere();
    }

    createEventHorizon() {
        // The event horizon - a perfectly black sphere
        // Using a custom shader to ensure it's absolutely black regardless of lighting
        const geometry = new THREE.SphereGeometry(
            this.params.schwarzschildRadius,
            64,
            64
        );

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 }
            },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;

                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;

                void main() {
                    // Absolute black - the void
                    // Slight edge darkening to give depth perception
                    vec3 viewDir = normalize(cameraPosition - vPosition);
                    float fresnel = 1.0 - max(dot(vNormal, viewDir), 0.0);

                    // Very subtle edge highlight to show the boundary
                    float edgeGlow = pow(fresnel, 8.0) * 0.05;

                    gl_FragColor = vec4(vec3(edgeGlow * 0.1), 1.0);
                }
            `,
            side: THREE.FrontSide
        });

        this.eventHorizon = new THREE.Mesh(geometry, material);
        this.eventHorizon.name = 'eventHorizon';
        this.group.add(this.eventHorizon);
    }

    createPhotonSphere() {
        // Photon sphere at 1.5x Schwarzschild radius
        // This is where light can orbit the black hole
        // Visualized as a subtle, ethereal glow
        const radius = this.params.schwarzschildRadius * 1.5;

        const geometry = new THREE.SphereGeometry(radius, 64, 64);

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0xff6633) },
                uOpacity: { value: 0.15 }
            },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                varying vec2 vUv;

                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform vec3 uColor;
                uniform float uOpacity;

                varying vec3 vNormal;
                varying vec3 vPosition;
                varying vec2 vUv;

                // Noise function for visual interest
                float noise(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }

                void main() {
                    vec3 viewDir = normalize(cameraPosition - vPosition);
                    float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 3.0);

                    // Animated shimmer effect
                    float shimmer = noise(vUv * 10.0 + uTime * 0.5) * 0.3 + 0.7;

                    // Edge glow effect
                    float glow = fresnel * uOpacity * shimmer;

                    // Color with slight variation
                    vec3 color = uColor * (0.8 + 0.2 * shimmer);

                    gl_FragColor = vec4(color, glow);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.FrontSide,
            depthWrite: false
        });

        this.photonSphere = new THREE.Mesh(geometry, material);
        this.photonSphere.name = 'photonSphere';
        this.group.add(this.photonSphere);
    }

    update(elapsedTime, params) {
        // Update event horizon shader
        if (this.eventHorizon.material.uniforms) {
            this.eventHorizon.material.uniforms.uTime.value = elapsedTime;
        }

        // Update photon sphere shader
        if (this.photonSphere.material.uniforms) {
            this.photonSphere.material.uniforms.uTime.value = elapsedTime;
        }
    }

    updateVisibility(params) {
        this.eventHorizon.visible = params.showEventHorizon;
        this.photonSphere.visible = params.showPhotonSphere;
    }

    updateSize(params) {
        // Update event horizon size
        const ehScale = params.schwarzschildRadius / 5; // 5 is the default
        this.eventHorizon.scale.setScalar(ehScale);

        // Update photon sphere size (1.5x event horizon)
        this.photonSphere.scale.setScalar(ehScale);
    }

    dispose() {
        this.eventHorizon.geometry.dispose();
        this.eventHorizon.material.dispose();
        this.photonSphere.geometry.dispose();
        this.photonSphere.material.dispose();
    }
}
