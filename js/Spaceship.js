/**
 * Spaceship.js - Object Falling Into Black Hole
 *
 * Simulates what an outside observer would see as a spaceship
 * approaches and falls into a black hole.
 *
 * Physical effects simulated:
 * 1. Gravitational Time Dilation - Ship appears to slow down near the horizon
 *    τ_observer = τ_ship * sqrt(1 - Rs/r) where Rs = Schwarzschild radius
 *
 * 2. Gravitational Redshift - Light from ship is redshifted
 *    λ_observed/λ_emitted = 1/sqrt(1 - Rs/r)
 *
 * 3. Spaghettification - Tidal forces stretch the ship radially
 *    Tidal acceleration ∝ 1/r³
 *
 * 4. Freeze Frame Effect - Ship appears to freeze at event horizon
 *    (never actually crosses from observer's POV)
 *
 * 5. Fading - Redshifted light eventually becomes invisible
 */

import * as THREE from 'three';

export class Spaceship {
    constructor(params) {
        this.params = params;
        this.group = new THREE.Group();

        // Spaceship state
        this.state = {
            active: false,
            // Position in polar coordinates (easier for orbital mechanics)
            radius: 100,           // Distance from black hole center
            angle: 0,              // Angle around black hole
            verticalAngle: 0.1,    // Slight inclination

            // Velocities
            radialVelocity: 0,     // Inward velocity
            angularVelocity: 0,    // Orbital velocity

            // For animation
            properTime: 0,         // Time experienced by ship
            observerTime: 0,       // Time seen by distant observer

            // Visual state
            redshiftFactor: 1,
            timeDilationFactor: 1,
            stretchFactor: 1,
            opacity: 1,

            // Original scale for reset
            originalScale: new THREE.Vector3(1, 1, 1)
        };

        // Configuration
        this.config = {
            startRadius: 80,       // Starting distance
            initialOrbitalSpeed: 0.3,
            infallRate: 0.15,      // How fast it spirals in
            shipScale: 1.5
        };

        this.createSpaceship();
        this.createTrail();
        this.reset();
    }

    createSpaceship() {
        // Create a stylized spaceship using basic geometries
        const shipGroup = new THREE.Group();

        // Main hull - elongated shape
        const hullGeometry = new THREE.ConeGeometry(0.5, 2.5, 8);
        const hullMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uBaseColor: { value: new THREE.Color(0x4488aa) },
                uRedshiftFactor: { value: 1.0 },
                uOpacity: { value: 1.0 },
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
                uniform vec3 uBaseColor;
                uniform float uRedshiftFactor;
                uniform float uOpacity;
                uniform float uTime;

                varying vec3 vNormal;
                varying vec3 vPosition;

                // Apply gravitational redshift to color
                vec3 applyRedshift(vec3 color, float factor) {
                    // Redshift moves colors toward red/infrared
                    // factor > 1 means redshifted
                    float shift = factor - 1.0;

                    // Shift hue toward red
                    vec3 redshifted = color;
                    redshifted.r = min(1.0, color.r + shift * 0.5);
                    redshifted.g = max(0.0, color.g - shift * 0.3);
                    redshifted.b = max(0.0, color.b - shift * 0.5);

                    // Also reduce overall brightness (light loses energy)
                    float energyLoss = 1.0 / (factor * factor);
                    redshifted *= energyLoss;

                    return redshifted;
                }

                void main() {
                    // Basic lighting
                    vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
                    float diffuse = max(dot(vNormal, lightDir), 0.3);

                    vec3 color = uBaseColor * diffuse;

                    // Apply redshift
                    color = applyRedshift(color, uRedshiftFactor);

                    // Engine glow at the back
                    float engineGlow = smoothstep(-1.0, -0.5, vPosition.y);
                    vec3 engineColor = vec3(0.3, 0.5, 1.0);
                    engineColor = applyRedshift(engineColor, uRedshiftFactor);
                    color += engineColor * engineGlow * 0.5;

                    gl_FragColor = vec4(color, uOpacity);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide
        });

        const hull = new THREE.Mesh(hullGeometry, hullMaterial);
        hull.rotation.x = Math.PI; // Point forward
        shipGroup.add(hull);

        // Cockpit
        const cockpitGeometry = new THREE.SphereGeometry(0.35, 16, 16);
        const cockpitMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uBaseColor: { value: new THREE.Color(0x88ccff) },
                uRedshiftFactor: { value: 1.0 },
                uOpacity: { value: 1.0 }
            },
            vertexShader: `
                varying vec3 vNormal;

                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 uBaseColor;
                uniform float uRedshiftFactor;
                uniform float uOpacity;

                varying vec3 vNormal;

                vec3 applyRedshift(vec3 color, float factor) {
                    float shift = factor - 1.0;
                    vec3 redshifted = color;
                    redshifted.r = min(1.0, color.r + shift * 0.5);
                    redshifted.g = max(0.0, color.g - shift * 0.3);
                    redshifted.b = max(0.0, color.b - shift * 0.5);
                    float energyLoss = 1.0 / (factor * factor);
                    redshifted *= energyLoss;
                    return redshifted;
                }

                void main() {
                    vec3 viewDir = normalize(cameraPosition);
                    float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 2.0);
                    vec3 color = mix(uBaseColor * 0.5, uBaseColor, fresnel);
                    color = applyRedshift(color, uRedshiftFactor);
                    gl_FragColor = vec4(color, uOpacity * 0.9);
                }
            `,
            transparent: true
        });

        const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
        cockpit.position.y = 0.8;
        shipGroup.add(cockpit);

        // Wings
        const wingGeometry = new THREE.BoxGeometry(2.5, 0.05, 0.8);
        const wingMaterial = hullMaterial.clone();
        wingMaterial.uniforms.uBaseColor.value = new THREE.Color(0x336688);

        const wing = new THREE.Mesh(wingGeometry, wingMaterial);
        wing.position.y = -0.3;
        shipGroup.add(wing);

        // Engine pods
        const engineGeometry = new THREE.CylinderGeometry(0.15, 0.2, 0.6, 8);
        const engineMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uRedshiftFactor: { value: 1.0 },
                uOpacity: { value: 1.0 },
                uTime: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vPosition;

                void main() {
                    vUv = uv;
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uRedshiftFactor;
                uniform float uOpacity;
                uniform float uTime;

                varying vec2 vUv;
                varying vec3 vPosition;

                vec3 applyRedshift(vec3 color, float factor) {
                    float shift = factor - 1.0;
                    vec3 redshifted = color;
                    redshifted.r = min(1.0, color.r + shift * 0.5);
                    redshifted.g = max(0.0, color.g - shift * 0.3);
                    redshifted.b = max(0.0, color.b - shift * 0.5);
                    float energyLoss = 1.0 / (factor * factor);
                    redshifted *= energyLoss;
                    return redshifted;
                }

                void main() {
                    // Glowing engine exhaust
                    float glow = smoothstep(0.3, -0.3, vPosition.y);
                    glow *= 0.5 + 0.5 * sin(uTime * 10.0 + vUv.x * 20.0);

                    vec3 engineColor = mix(
                        vec3(0.2, 0.5, 1.0),
                        vec3(1.0, 0.8, 0.3),
                        glow
                    );

                    engineColor = applyRedshift(engineColor, uRedshiftFactor);

                    float alpha = uOpacity * (0.5 + glow * 0.5);
                    gl_FragColor = vec4(engineColor * (1.0 + glow), alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending
        });

        const engineLeft = new THREE.Mesh(engineGeometry, engineMaterial);
        engineLeft.position.set(-0.8, -0.8, 0);
        shipGroup.add(engineLeft);

        const engineRight = new THREE.Mesh(engineGeometry, engineMaterial.clone());
        engineRight.position.set(0.8, -0.8, 0);
        shipGroup.add(engineRight);

        // Store references for updates
        this.shipMeshes = [hull, cockpit, wing, engineLeft, engineRight];
        this.shipGroup = shipGroup;
        this.shipGroup.scale.setScalar(this.config.shipScale);

        this.group.add(shipGroup);
    }

    createTrail() {
        // Create a trail showing the spaceship's path
        const maxTrailPoints = 500;
        const trailGeometry = new THREE.BufferGeometry();

        const positions = new Float32Array(maxTrailPoints * 3);
        const colors = new Float32Array(maxTrailPoints * 3);
        const alphas = new Float32Array(maxTrailPoints);

        trailGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        trailGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        trailGeometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

        const trailMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uRedshiftFactor: { value: 1.0 }
            },
            vertexShader: `
                attribute float alpha;
                varying vec3 vColor;
                varying float vAlpha;

                void main() {
                    vColor = color;
                    vAlpha = alpha;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = 2.0;
                }
            `,
            fragmentShader: `
                uniform float uRedshiftFactor;
                varying vec3 vColor;
                varying float vAlpha;

                void main() {
                    if (vAlpha < 0.01) discard;

                    vec3 color = vColor;
                    // Apply redshift to trail
                    float shift = uRedshiftFactor - 1.0;
                    color.r = min(1.0, color.r + shift * 0.3);
                    color.g = max(0.0, color.g - shift * 0.2);
                    color.b = max(0.0, color.b - shift * 0.3);

                    gl_FragColor = vec4(color, vAlpha * 0.7);
                }
            `,
            transparent: true,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.trail = new THREE.Points(trailGeometry, trailMaterial);
        this.trailPositions = [];
        this.maxTrailPoints = maxTrailPoints;

        this.group.add(this.trail);
    }

    reset() {
        this.state.active = false;
        this.state.radius = this.config.startRadius;
        this.state.angle = Math.random() * Math.PI * 2;
        this.state.verticalAngle = (Math.random() - 0.5) * 0.3;
        this.state.radialVelocity = -this.config.infallRate;
        this.state.angularVelocity = this.config.initialOrbitalSpeed;
        this.state.properTime = 0;
        this.state.observerTime = 0;
        this.state.redshiftFactor = 1;
        this.state.timeDilationFactor = 1;
        this.state.stretchFactor = 1;
        this.state.opacity = 1;

        // Reset visual state
        this.shipGroup.scale.setScalar(this.config.shipScale);
        this.updateShipMaterials();

        // Clear trail
        this.trailPositions = [];
        this.updateTrail();

        // Update position
        this.updatePosition();
    }

    start() {
        this.reset();
        this.state.active = true;
    }

    stop() {
        this.state.active = false;
    }

    updatePosition() {
        // Convert polar to Cartesian coordinates
        const r = this.state.radius;
        const theta = this.state.angle;
        const phi = this.state.verticalAngle;

        const x = r * Math.cos(theta) * Math.cos(phi);
        const y = r * Math.sin(phi);
        const z = r * Math.sin(theta) * Math.cos(phi);

        this.shipGroup.position.set(x, y, z);

        // Orient ship to face direction of motion (tangent to orbit + inward component)
        const tangent = new THREE.Vector3(
            -Math.sin(theta),
            0,
            Math.cos(theta)
        );
        const radial = new THREE.Vector3(x, y, z).normalize().multiplyScalar(-1);

        // Blend between tangent (orbital) and radial (infall) based on velocities
        const direction = tangent.multiplyScalar(this.state.angularVelocity)
            .add(radial.multiplyScalar(Math.abs(this.state.radialVelocity) * 2));
        direction.normalize();

        // Look in direction of motion
        const up = new THREE.Vector3(0, 1, 0);
        const lookTarget = this.shipGroup.position.clone().add(direction);
        this.shipGroup.lookAt(lookTarget);
        this.shipGroup.rotateX(Math.PI / 2); // Adjust for cone orientation
    }

    updateShipMaterials() {
        const redshift = this.state.redshiftFactor;
        const opacity = this.state.opacity;
        const time = this.state.observerTime;

        this.shipMeshes.forEach(mesh => {
            if (mesh.material.uniforms) {
                if (mesh.material.uniforms.uRedshiftFactor) {
                    mesh.material.uniforms.uRedshiftFactor.value = redshift;
                }
                if (mesh.material.uniforms.uOpacity) {
                    mesh.material.uniforms.uOpacity.value = opacity;
                }
                if (mesh.material.uniforms.uTime) {
                    mesh.material.uniforms.uTime.value = time;
                }
            }
        });

        // Update trail material
        if (this.trail.material.uniforms) {
            this.trail.material.uniforms.uRedshiftFactor.value = redshift;
        }
    }

    updateTrail() {
        const positions = this.trail.geometry.attributes.position.array;
        const colors = this.trail.geometry.attributes.color.array;
        const alphas = this.trail.geometry.attributes.alpha.array;

        // Fill arrays from trail positions
        for (let i = 0; i < this.maxTrailPoints; i++) {
            if (i < this.trailPositions.length) {
                const point = this.trailPositions[i];
                positions[i * 3] = point.x;
                positions[i * 3 + 1] = point.y;
                positions[i * 3 + 2] = point.z;

                // Color based on redshift at that point
                const redshift = point.redshift || 1;
                colors[i * 3] = Math.min(1, 0.3 + (redshift - 1) * 0.3);
                colors[i * 3 + 1] = Math.max(0, 0.5 - (redshift - 1) * 0.2);
                colors[i * 3 + 2] = Math.max(0, 1.0 - (redshift - 1) * 0.4);

                // Alpha fades for older points
                const age = i / this.trailPositions.length;
                alphas[i] = (1 - age) * (point.opacity || 1);
            } else {
                positions[i * 3] = 0;
                positions[i * 3 + 1] = 0;
                positions[i * 3 + 2] = 0;
                alphas[i] = 0;
            }
        }

        this.trail.geometry.attributes.position.needsUpdate = true;
        this.trail.geometry.attributes.color.needsUpdate = true;
        this.trail.geometry.attributes.alpha.needsUpdate = true;
    }

    update(deltaTime, params) {
        if (!this.state.active) return;

        const Rs = params.schwarzschildRadius;
        const r = this.state.radius;

        // Calculate relativistic factors
        // Time dilation: dt_observer = dt_proper / sqrt(1 - Rs/r)
        // At r = Rs, this goes to infinity (time stops for observer)
        const schwarzschildFactor = 1 - Rs / r;

        if (schwarzschildFactor <= 0.001) {
            // Effectively at the event horizon - freeze
            this.state.timeDilationFactor = 1000;
            this.state.opacity = Math.max(0, this.state.opacity - deltaTime * 0.5);

            if (this.state.opacity <= 0.01) {
                // Ship has "faded" from view
                this.state.active = false;
            }
            return;
        }

        // Time dilation factor
        this.state.timeDilationFactor = 1 / Math.sqrt(schwarzschildFactor);

        // Redshift factor (z + 1 = 1/sqrt(1 - Rs/r))
        this.state.redshiftFactor = this.state.timeDilationFactor;

        // Apply time dilation to movement (ship appears to slow down)
        const effectiveDelta = deltaTime / this.state.timeDilationFactor;

        // Update proper time (what the ship experiences)
        this.state.properTime += effectiveDelta;
        this.state.observerTime += deltaTime;

        // Orbital mechanics
        // Angular momentum conservation: r² * dθ/dt = const (approximately)
        // But we're losing energy, so spiral inward
        const angularMomentum = this.state.radius * this.state.angularVelocity;

        // Update angle (orbital motion)
        this.state.angle += this.state.angularVelocity * effectiveDelta;

        // Infall - accelerate as we get closer (simplified)
        // Real physics is more complex but this captures the essence
        const gravitationalAccel = Rs / (r * r) * 5;
        this.state.radialVelocity -= gravitationalAccel * effectiveDelta;

        // Update radius
        this.state.radius += this.state.radialVelocity * effectiveDelta;

        // Angular velocity increases as radius decreases (conservation of angular momentum)
        this.state.angularVelocity = angularMomentum / (this.state.radius + 0.1);

        // Spaghettification - tidal stretching
        // Tidal force ∝ 1/r³, significant only very close
        const tidalFactor = Math.pow(Rs / r, 3) * 10;
        this.state.stretchFactor = 1 + tidalFactor;

        // Apply stretching (elongate in radial direction)
        const stretch = Math.min(this.state.stretchFactor, 5); // Cap for visual sanity
        this.shipGroup.scale.set(
            this.config.shipScale / Math.sqrt(stretch),
            this.config.shipScale * stretch,
            this.config.shipScale / Math.sqrt(stretch)
        );

        // Opacity decreases due to extreme redshift (light shifted to invisible wavelengths)
        // Also dimming due to energy loss
        const energyFactor = 1 / (this.state.redshiftFactor * this.state.redshiftFactor);
        this.state.opacity = Math.max(0.05, energyFactor);

        // Update position and materials
        this.updatePosition();
        this.updateShipMaterials();

        // Add to trail (less frequently as time dilates)
        if (Math.random() < effectiveDelta * 30) {
            this.trailPositions.unshift({
                x: this.shipGroup.position.x,
                y: this.shipGroup.position.y,
                z: this.shipGroup.position.z,
                redshift: this.state.redshiftFactor,
                opacity: this.state.opacity
            });

            // Limit trail length
            if (this.trailPositions.length > this.maxTrailPoints) {
                this.trailPositions.pop();
            }
        }

        this.updateTrail();

        // Check if we should end
        if (this.state.radius < Rs * 1.001) {
            // Freeze at horizon
            this.state.radius = Rs * 1.001;
        }
    }

    setVisible(visible) {
        this.group.visible = visible;
    }

    getState() {
        return { ...this.state };
    }

    dispose() {
        this.shipMeshes.forEach(mesh => {
            mesh.geometry.dispose();
            mesh.material.dispose();
        });
        this.trail.geometry.dispose();
        this.trail.material.dispose();
    }
}
