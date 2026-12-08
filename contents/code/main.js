// Yakuake Snap Position
// Forces Yakuake's top Y-coordinate to a configurable pixel offset so it sits
// flush under a floating top panel, and switches to a second offset while the
// panel is attached to the screen edge (Plasma de-floats a floating panel when
// a window is maximized, which moves the panel's visible bottom edge up).

var DEFAULTS = {
    targetY: 46,
    targetYMaximized: 38,
    trackMaximized: true
};

// KWin::MaximizeMode::MaximizeVertical
var MAXIMIZE_VERTICAL = 2;

var settings = readSettings();

function readSettings() {
    return {
        targetY: readConfig("TargetY", DEFAULTS.targetY),
        targetYMaximized: readConfig("TargetYMaximized", DEFAULTS.targetYMaximized),
        trackMaximized: readConfig("TrackMaximized", DEFAULTS.trackMaximized) !== false
    };
}

function isYakuake(window) {
    return !!window && !!window.resourceClass &&
        window.resourceClass.toString().toLowerCase().indexOf("yakuake") !== -1;
}

// The panel de-floats as soon as a window is maximized vertically (a horizontal
// only maximize does not move it) or goes fullscreen.
function isVerticallyMaximized(window) {
    if (!window || !window.normalWindow) return false;
    if (window.fullScreen) return true;
    var mode = window.maximizeMode;
    return typeof mode === "number" && (mode & MAXIMIZE_VERTICAL) !== 0;
}

// Windows on other outputs can move their own panel but not ours.
function sharesOutput(window, other) {
    var output = window && window.output;
    var otherOutput = other && other.output;
    if (!output || !otherOutput) return true;
    return output === otherOutput || output.name === otherOutput.name;
}

function hasMaximizedWindowOn(window) {
    var clients = workspace.windowList();
    for (var i = 0; i < clients.length; i++) {
        var other = clients[i];
        if (other === window) continue;
        if (!isVerticallyMaximized(other)) continue;
        if (!sharesOutput(window, other)) continue;
        return true;
    }
    return false;
}

function targetYFor(window) {
    if (!settings.trackMaximized) return settings.targetY;
    return hasMaximizedWindowOn(window) ? settings.targetYMaximized : settings.targetY;
}

function snapYakuake(window) {
    if (!isYakuake(window)) return;
    var targetY = targetYFor(window);
    var geometry = window.frameGeometry;
    if (!geometry || Math.round(geometry.y) === targetY) return;
    var moved = Object.assign({}, geometry);
    moved.y = targetY;
    window.frameGeometry = moved;
}

function applyToExisting() {
    var clients = workspace.windowList();
    for (var i = 0; i < clients.length; i++) {
        snapYakuake(clients[i]);
    }
}

function watchWindow(window) {
    if (!window) return;
    if (isYakuake(window)) {
        window.frameGeometryChanged.connect(function() {
            snapYakuake(window);
        });
    }
    window.maximizedChanged.connect(function() {
        applyToExisting();
    });
    window.fullScreenChanged.connect(function() {
        applyToExisting();
    });
}

options.configChanged.connect(function() {
    settings = readSettings();
    applyToExisting();
});

workspace.windowAdded.connect(function(window) {
    watchWindow(window);
    snapYakuake(window);
});

if (typeof workspace.windowRemoved !== "undefined") {
    // Closing a maximized window lets the panel float again.
    workspace.windowRemoved.connect(function() {
        applyToExisting();
    });
}

var existing = workspace.windowList();
for (var i = 0; i < existing.length; i++) {
    watchWindow(existing[i]);
}
applyToExisting();
