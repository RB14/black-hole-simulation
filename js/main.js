/**
 * Black Hole Simulation - Main Entry Point
 *
 * A realistic, interactive 3D black hole visualization using Three.js
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { BlackHole } from './BlackHole.js';
import { AccretionDisk } from './AccretionDisk.js';
import { StarField } from './StarField.js';
import { LensingPass } from './Lensing.js';
import { Spaceship } from './Spaceship.js';
import { createGUI } from './Controls.js';

class BlackHoleSimulation {
    constructor() {
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.composer = null;

        // Simulation objects
        this.blackHole = null;
        this.accretionDisk = null;
        this.starField = null;
        this.spaceship = null;

        // Spaceship telemetry info (will be set by Controls.js)
        this.spaceshipInfo = null;

        // Simulation parameters (can be adjusted via GUI)
        this.params = {
            // Black hole properties
            blackHoleMass: 1.0,           // Relative mass (affects size)
            schwarzschildRadius: 5,        // Event horizon radius

            // Accretion disk
            diskInnerRadius: 7.5,          // ISCO ~1.5x Schwarzschild for non-rotating
            diskOuterRadius: 25,
            diskRotationSpeed: 0.3,
            diskBrightness: 1.5,
            diskTemperature: 1.0,          // Color temperature modifier

            // Visual effects
            bloomStrength: 1.5,
            bloomRadius: 0.5,
            bloomThreshold: 0.2,
            lensingStrength: 1.0,

            // Star field
            starCount: 10000,
            starFieldRadius: 500,

            // Animation
            timeScale: 1.0,
            paused: false,

            // Visibility toggles
            showEventHorizon: true,
            showPhotonSphere: true,
            showAccretionDisk: true,
            showStarField: true,
            showLensing: true,

            // Spaceship parameters
            showSpaceship: true,
            spaceshipStartDistance: 80,
            spaceshipInfallRate: 0.15,
            spaceshipOrbitalSpeed: 0.3
        };

        // Time tracking
        this.clock = new THREE.Clock();
        this.elapsedTime = 0;

        // FPS counter
        this.frameCount = 0;
        this.lastFpsUpdate = 0;

        // Initialize
        this.init();
    }

    init() {
        this.setupRenderer();
        this.setupScene();
        this.setupCamera();
        this.setupControls();
        this.setupLighting();
        this.createObjects();
        this.setupPostProcessing();
        this.setupGUI();
        this.setupEventListeners();

        // Start the animation loop
        this.animate();
    }

    setupRenderer() {
        const canvas = document.getElementById('canvas');

        this.renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: false
        });

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000000);
    }

    setupCamera() {
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 2000);
        this.camera.position.set(0, 30, 60);
        this.camera.lookAt(0, 0, 0);
    }

    setupControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 15;
        this.controls.maxDistance = 500;
        this.controls.enablePan = true;
        this.controls.panSpeed = 0.5;
        this.controls.rotateSpeed = 0.5;
        this.controls.zoomSpeed = 1.0;

        // Set initial target
        this.controls.target.set(0, 0, 0);
    }

    setupLighting() {
        // Minimal ambient light - most light comes from accretion disk
        const ambientLight = new THREE.AmbientLight(0x111111, 0.5);
        this.scene.add(ambientLight);

        // Add a subtle directional light for the spaceship
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.3);
        dirLight.position.set(50, 50, 50);
        this.scene.add(dirLight);
    }

    createObjects() {
        // Create black hole (event horizon + photon sphere)
        this.blackHole = new BlackHole(this.params);
        this.scene.add(this.blackHole.group);

        // Create accretion disk
        this.accretionDisk = new AccretionDisk(this.params);
        this.scene.add(this.accretionDisk.mesh);

        // Create star field
        this.starField = new StarField(this.params);
        this.scene.add(this.starField.particles);

        // Create spaceship
        this.spaceship = new Spaceship(this.params);
        this.scene.add(this.spaceship.group);
    }

    setupPostProcessing() {
        this.composer = new EffectComposer(this.renderer);

        // Base render pass
        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        // Gravitational lensing pass
        this.lensingPass = new LensingPass(this.params);
        this.composer.addPass(this.lensingPass.pass);

        // Bloom pass for the glowing accretion disk
        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            this.params.bloomStrength,
            this.params.bloomRadius,
            this.params.bloomThreshold
        );
        this.composer.addPass(this.bloomPass);
    }

    setupGUI() {
        this.gui = createGUI(this.params, this);
    }

    setupEventListeners() {
        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());

        // Keyboard shortcuts
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
    }

    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
        this.composer.setSize(width, height);

        // Update lensing pass resolution
        if (this.lensingPass) {
            this.lensingPass.updateResolution(width, height);
        }
    }

    onKeyDown(event) {
        switch(event.code) {
            case 'Space':
                event.preventDefault();
                this.params.paused = !this.params.paused;
                break;
            case 'KeyR':
                this.resetCamera();
                break;
            case 'KeyL':
                // Quick launch spaceship
                this.launchSpaceship();
                break;
        }
    }

    resetCamera() {
        this.camera.position.set(0, 30, 60);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    // Spaceship control methods
    launchSpaceship() {
        if (this.spaceship) {
            // Update spaceship config from params
            this.spaceship.config.startRadius = this.params.spaceshipStartDistance;
            this.spaceship.config.infallRate = this.params.spaceshipInfallRate;
            this.spaceship.config.initialOrbitalSpeed = this.params.spaceshipOrbitalSpeed;
            this.spaceship.start();
        }
    }

    resetSpaceship() {
        if (this.spaceship) {
            this.spaceship.reset();
        }
    }

    updateSpaceshipTelemetry() {
        if (!this.spaceshipInfo || !this.spaceship) return;

        const state = this.spaceship.getState();
        const Rs = this.params.schwarzschildRadius;

        if (state.active) {
            // Distance in Schwarzschild radii
            const distanceRs = state.radius / Rs;
            this.spaceshipInfo.distance = `${distanceRs.toFixed(2)} Rs`;

            // Time dilation (how much slower time appears to pass on ship)
            this.spaceshipInfo.timeDilation = `${state.timeDilationFactor.toFixed(2)}x`;

            // Redshift z value (z = λ_obs/λ_emit - 1)
            const z = state.redshiftFactor - 1;
            this.spaceshipInfo.redshift = `z = ${z.toFixed(2)}`;

            // Status based on position
            if (distanceRs < 1.1) {
                this.spaceshipInfo.status = '⚠️ At horizon!';
            } else if (distanceRs < 2) {
                this.spaceshipInfo.status = '🔴 Critical!';
            } else if (distanceRs < 5) {
                this.spaceshipInfo.status = '🟠 Danger zone';
            } else if (distanceRs < 10) {
                this.spaceshipInfo.status = '🟡 Approaching';
            } else {
                this.spaceshipInfo.status = '🟢 Falling in';
            }
        } else {
            this.spaceshipInfo.distance = '-- Rs';
            this.spaceshipInfo.timeDilation = '1.00x';
            this.spaceshipInfo.redshift = 'z = 0.00';
            this.spaceshipInfo.status = 'Ready';
        }
    }

    updateFPS() {
        this.frameCount++;
        const now = performance.now();

        if (now - this.lastFpsUpdate >= 1000) {
            const fps = Math.round(this.frameCount * 1000 / (now - this.lastFpsUpdate));
            document.getElementById('fps').textContent = `FPS: ${fps}`;
            this.frameCount = 0;
            this.lastFpsUpdate = now;
        }
    }

    update(deltaTime) {
        if (this.params.paused) return;

        const scaledDelta = deltaTime * this.params.timeScale;
        this.elapsedTime += scaledDelta;

        // Update all simulation components
        if (this.blackHole) {
            this.blackHole.update(this.elapsedTime, this.params);
        }

        if (this.accretionDisk) {
            this.accretionDisk.update(this.elapsedTime, this.params);
            this.accretionDisk.updateCameraPosition(this.camera.position);
        }

        if (this.starField) {
            this.starField.update(this.elapsedTime, this.params);
        }

        // Update spaceship
        if (this.spaceship) {
            this.spaceship.update(scaledDelta, this.params);
            this.updateSpaceshipTelemetry();
        }

        // Update lensing effect
        if (this.lensingPass) {
            this.lensingPass.update(this.elapsedTime, this.camera, this.params);
        }

        // Update bloom parameters
        if (this.bloomPass) {
            this.bloomPass.strength = this.params.bloomStrength;
            this.bloomPass.radius = this.params.bloomRadius;
            this.bloomPass.threshold = this.params.bloomThreshold;
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = this.clock.getDelta();

        // Update controls
        this.controls.update();

        // Update simulation
        this.update(deltaTime);

        // Render
        this.composer.render();

        // Update FPS counter
        this.updateFPS();
    }

    // Public methods for external control
    setParameter(name, value) {
        if (this.params.hasOwnProperty(name)) {
            this.params[name] = value;
            this.onParameterChange(name, value);
        }
    }

    onParameterChange(name, value) {
        // Handle visibility toggles
        if (name === 'showEventHorizon' || name === 'showPhotonSphere') {
            this.blackHole.updateVisibility(this.params);
        }

        if (name === 'showAccretionDisk') {
            this.accretionDisk.mesh.visible = value;
        }

        if (name === 'showStarField') {
            this.starField.particles.visible = value;
        }

        if (name === 'showLensing') {
            this.lensingPass.pass.enabled = value;
        }

        if (name === 'showSpaceship') {
            this.spaceship.setVisible(value);
        }

        // Handle size changes
        if (name === 'schwarzschildRadius') {
            this.blackHole.updateSize(this.params);
            this.accretionDisk.updateGeometry(this.params);
        }
    }
}

// Initialize the simulation when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.simulation = new BlackHoleSimulation();
});
