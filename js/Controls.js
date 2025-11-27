/**
 * Controls.js - Interactive GUI Controls
 *
 * Uses lil-gui (lightweight GUI library) loaded from CDN
 * Provides real-time parameter adjustment for the simulation
 */

// We'll dynamically import lil-gui from CDN
let GUI;

export async function createGUI(params, simulation) {
    // Dynamically import lil-gui
    const module = await import('https://cdn.jsdelivr.net/npm/lil-gui@0.19/+esm');
    GUI = module.GUI;

    const gui = new GUI({ title: '🌌 Black Hole Controls' });

    // Black Hole Properties
    const blackHoleFolder = gui.addFolder('Black Hole');

    blackHoleFolder.add(params, 'schwarzschildRadius', 2, 15, 0.5)
        .name('Event Horizon Size')
        .onChange((value) => {
            simulation.onParameterChange('schwarzschildRadius', value);
        });

    blackHoleFolder.add(params, 'showEventHorizon')
        .name('Show Event Horizon')
        .onChange((value) => {
            simulation.onParameterChange('showEventHorizon', value);
        });

    blackHoleFolder.add(params, 'showPhotonSphere')
        .name('Show Photon Sphere')
        .onChange((value) => {
            simulation.onParameterChange('showPhotonSphere', value);
        });

    // Accretion Disk
    const diskFolder = gui.addFolder('Accretion Disk');

    diskFolder.add(params, 'showAccretionDisk')
        .name('Show Disk')
        .onChange((value) => {
            simulation.onParameterChange('showAccretionDisk', value);
        });

    diskFolder.add(params, 'diskRotationSpeed', 0.05, 1.0, 0.05)
        .name('Rotation Speed');

    diskFolder.add(params, 'diskBrightness', 0.5, 3.0, 0.1)
        .name('Brightness');

    diskFolder.add(params, 'diskTemperature', 0.5, 2.0, 0.1)
        .name('Temperature');

    // Gravitational Lensing
    const lensingFolder = gui.addFolder('Gravitational Lensing');

    lensingFolder.add(params, 'showLensing')
        .name('Enable Lensing')
        .onChange((value) => {
            simulation.onParameterChange('showLensing', value);
        });

    lensingFolder.add(params, 'lensingStrength', 0.0, 2.0, 0.1)
        .name('Lensing Strength');

    // Visual Effects
    const effectsFolder = gui.addFolder('Visual Effects');

    effectsFolder.add(params, 'bloomStrength', 0.0, 3.0, 0.1)
        .name('Bloom Intensity');

    effectsFolder.add(params, 'bloomRadius', 0.0, 1.0, 0.05)
        .name('Bloom Radius');

    effectsFolder.add(params, 'bloomThreshold', 0.0, 1.0, 0.05)
        .name('Bloom Threshold');

    // Star Field
    const starsFolder = gui.addFolder('Star Field');

    starsFolder.add(params, 'showStarField')
        .name('Show Stars')
        .onChange((value) => {
            simulation.onParameterChange('showStarField', value);
        });

    // Animation Controls
    const animationFolder = gui.addFolder('Animation');

    animationFolder.add(params, 'timeScale', 0.1, 3.0, 0.1)
        .name('Time Scale');

    animationFolder.add(params, 'paused')
        .name('Paused');

    // Spaceship Simulation
    const spaceshipFolder = gui.addFolder('🚀 Spaceship');

    spaceshipFolder.add(params, 'showSpaceship')
        .name('Show Spaceship')
        .onChange((value) => {
            simulation.onParameterChange('showSpaceship', value);
        });

    spaceshipFolder.add(params, 'spaceshipStartDistance', 40, 150, 5)
        .name('Start Distance');

    spaceshipFolder.add(params, 'spaceshipInfallRate', 0.05, 0.4, 0.05)
        .name('Infall Speed');

    spaceshipFolder.add(params, 'spaceshipOrbitalSpeed', 0.1, 0.6, 0.05)
        .name('Orbital Speed');

    const spaceshipActions = {
        launchSpaceship: () => simulation.launchSpaceship(),
        resetSpaceship: () => simulation.resetSpaceship()
    };

    spaceshipFolder.add(spaceshipActions, 'launchSpaceship').name('🚀 Launch!');
    spaceshipFolder.add(spaceshipActions, 'resetSpaceship').name('🔄 Reset');

    // Spaceship info display (read-only)
    const spaceshipInfo = {
        distance: '-- Rs',
        timeDilation: '1.00x',
        redshift: 'z = 0.00',
        status: 'Ready'
    };

    const infoFolder = spaceshipFolder.addFolder('Telemetry');
    const distanceController = infoFolder.add(spaceshipInfo, 'distance').name('Distance').listen();
    const dilationController = infoFolder.add(spaceshipInfo, 'timeDilation').name('Time Dilation').listen();
    const redshiftController = infoFolder.add(spaceshipInfo, 'redshift').name('Redshift').listen();
    const statusController = infoFolder.add(spaceshipInfo, 'status').name('Status').listen();

    // Disable editing on info fields
    distanceController.domElement.style.pointerEvents = 'none';
    dilationController.domElement.style.pointerEvents = 'none';
    redshiftController.domElement.style.pointerEvents = 'none';
    statusController.domElement.style.pointerEvents = 'none';

    // Store reference for updates
    simulation.spaceshipInfo = spaceshipInfo;

    spaceshipFolder.open();
    infoFolder.open();

    // Quick Actions
    const actionsFolder = gui.addFolder('Actions');

    const actions = {
        resetCamera: () => simulation.resetCamera(),
        togglePause: () => {
            params.paused = !params.paused;
            gui.controllersRecursive().find(c => c.property === 'paused')?.updateDisplay();
        }
    };

    actionsFolder.add(actions, 'resetCamera').name('Reset Camera (R)');
    actionsFolder.add(actions, 'togglePause').name('Toggle Pause (Space)');

    // Presets
    const presetsFolder = gui.addFolder('Presets');

    const presets = {
        realistic: () => {
            params.schwarzschildRadius = 5;
            params.diskRotationSpeed = 0.3;
            params.diskBrightness = 1.5;
            params.diskTemperature = 1.0;
            params.lensingStrength = 1.0;
            params.bloomStrength = 1.5;
            updateAllControllers();
            simulation.onParameterChange('schwarzschildRadius', params.schwarzschildRadius);
        },
        dramatic: () => {
            params.schwarzschildRadius = 7;
            params.diskRotationSpeed = 0.5;
            params.diskBrightness = 2.5;
            params.diskTemperature = 1.5;
            params.lensingStrength = 1.5;
            params.bloomStrength = 2.5;
            updateAllControllers();
            simulation.onParameterChange('schwarzschildRadius', params.schwarzschildRadius);
        },
        subtle: () => {
            params.schwarzschildRadius = 4;
            params.diskRotationSpeed = 0.2;
            params.diskBrightness = 1.0;
            params.diskTemperature = 0.8;
            params.lensingStrength = 0.5;
            params.bloomStrength = 0.8;
            updateAllControllers();
            simulation.onParameterChange('schwarzschildRadius', params.schwarzschildRadius);
        },
        interstellar: () => {
            // Inspired by the movie Interstellar's Gargantua
            params.schwarzschildRadius = 6;
            params.diskRotationSpeed = 0.4;
            params.diskBrightness = 2.0;
            params.diskTemperature = 1.2;
            params.lensingStrength = 1.3;
            params.bloomStrength = 1.8;
            updateAllControllers();
            simulation.onParameterChange('schwarzschildRadius', params.schwarzschildRadius);
        }
    };

    presetsFolder.add(presets, 'realistic').name('🔬 Realistic');
    presetsFolder.add(presets, 'dramatic').name('🎬 Dramatic');
    presetsFolder.add(presets, 'subtle').name('🌙 Subtle');
    presetsFolder.add(presets, 'interstellar').name('🎥 Interstellar Style');

    // Helper to update all controllers after preset change
    function updateAllControllers() {
        gui.controllersRecursive().forEach(c => c.updateDisplay());
    }

    // Open some folders by default
    blackHoleFolder.open();
    diskFolder.open();

    // Position the GUI
    gui.domElement.style.position = 'absolute';
    gui.domElement.style.top = '20px';
    gui.domElement.style.right = '20px';

    return gui;
}
