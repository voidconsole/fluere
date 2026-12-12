class World {
	constructor(particleCount, particleGenerator, constrainX = "reflect", constrainY = "reflect", trail = 0, wallCount = null, wallGenerator = null, shape = null, frameRate = 30, maxSpeed = 15) {
		this.particleCount = particleCount
		this.particleGenerator = particleGenerator
		this.constrainX = constrainX
		this.constrainY = constrainY
		this.wallCount = wallCount
		this.wallGenerator = wallGenerator
		this.trailLength = trail
		this.frameRate = frameRate
		this.svgPath = shape
		this.maxSpeed = maxSpeed // speed that is drawn fully red; null keeps the slider where it is (15 at start)
	}
}

// Math.random() is in [0, 1), so a velocity component of rnd() always points forward and the whole gas drifts.
// A component that should be thermal (random with a zero mean) is (rnd() - 0.5) * range.
// Also, every "reflect" side of a world is a real wall just outside the screen, and an emitter can take
// span: [a, b] (emit only from that part of its side) and spread (a random velocity part, so the gas has a
// temperature), see the Help window.

// Heat transmission wave and pressure
// What this setup really does: the position is random over the whole screen, but a particle that lands in
// x < 500 is moved right by 400. So everything ends up at x > 400, and the strip x in [400, 900] is
// twice as dense as the gas beyond it (x in [900, 1200]). The two velocity branches are the same: each
// component of the velocity is random with a zero mean (x in +-5, y in +-0.5), so the gas is hot along x
// and cool along y. The dense strip expands into the sparse gas on its right, which is a pressure wave,
// and the extra random motion along x spreads out as a heat front. Size 50 is big, so the particles are
// close to jammed in the dense strip and the pressure there is far above the ideal gas value. Put a box
// in the dense strip and one in the sparse gas to see rho, P and T on each side of the front.
function heatWaveGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	let size = 50
	let mass = 1
	let position = new Vector(rnd() * w, rnd() * h)
	let velocity
	if (position.x > 500) {
		velocity = new Vector((rnd() - 0.5) * 10, rnd() - 0.5)
	} else {
		position = new Vector(position.x + 400, position.y)
		velocity = new Vector((rnd() - 0.5) * 10, rnd() - 0.5)
	}

	return [size, position, velocity, mass]
}
var HeatTransmissionWave = new World(600, heatWaveGen, "reflect", "reflect")


// High speed line above cold gas
// A red layer at speed 20 above a blue gas at speed 2, all moving along x, the x edges wrap so it keeps going
// round. The gas in y in [300, 400] is moved down by 200, which leaves an empty gap between the fast layer
// and the slow gas, so the two meet as the gap closes. Entrainment: the fast layer drags the slow gas along
// with it by collisions (momentum exchange), and the speed profile between them smooths out. Put a box in the
// fast layer, one in the slow gas and one at the boundary, v goes from about 20 to about 2 and the arrows
// show the drag. For the pressure side of this (a fast, cold jet has a lower static pressure than the gas
// around it) see Venturi Spray.
function highSpeedLineGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	let size = 20
	let mass = 1
	let position = new Vector(rnd() * w, rnd() * h)
	let velocity
	if (position.y < 300) {
		velocity = new Vector(20, rnd() - 0.5)
	} else if (position.y > 300 && position.y < 400) {
		position = new Vector(position.x, position.y + 200)
		velocity = new Vector(2, rnd() - 0.5)
	} else {
		velocity = new Vector(2, rnd() - 0.5)
	}

	return [size, position, velocity, mass]
}
var blowOver = new World(700, highSpeedLineGen, "wrap", "reflect")

// Projectile: a heavy sphere crashing into a fluid
// A size 100, mass 100 sphere comes from the left into a fluid that fills the screen to the right of
// fluidStart: small discs (mass 1) with a slow random velocity, on a perfect grid (every row and column
// full, so nothing is missing at the corners and nothing overlaps at t = 0).
let fluidStart = 0.35 // fraction of the width where the fluid begins
// rows x cols closest to count whose cells are close to square
function gridShape(count) {
	let regionW = window.innerWidth * (1 - fluidStart)
	let h = window.innerHeight
	let best = null
	for (let rows = 1; rows <= count; rows++) {
		let cols = Math.max(1, Math.round(count / rows))
		let score = (Math.abs(rows * cols - count) / count) * 2 + Math.abs(Math.log((regionW / cols) / (h / rows)))
		if (!best || score < best.score) best = { rows, cols, score }
	}
	return { rows: best.rows, cols: best.cols, count: best.rows * best.cols, dx: regionW / best.cols, dy: h / best.rows }
}
function fluidSlot(j, grid) {
	return new Vector(
		window.innerWidth * fluidStart + ((j % grid.cols) + 0.5) * grid.dx,
		(Math.floor(j / grid.cols) + 0.5) * grid.dy
	)
}
let fluidGrid = gridShape(1000)
function projectileGen(index) {
	let rnd = () => Math.random()
	let h = window.innerHeight
	if (index === 0) return [100, new Vector(90, h / 2), new Vector(12, 0), 100]
	return [25, fluidSlot(index - 1, fluidGrid), new Vector(rnd() - 0.5, rnd() - 0.5), 1]
}
var projectile = new World(fluidGrid.count + 1, projectileGen, "reflect", "reflect", 0, null, null, null, 30, 12)

// High resolution: a heavier (mass 200), faster (16) sphere into a far finer fluid. The disc size follows
// from the grid (94% of the cell), so it is packed as densely as the grid allows without overlapping.
let fluidGridHD = gridShape(12000)
function projectileGenHD(index) {
	let rnd = () => Math.random()
	let h = window.innerHeight
	if (index === 0) return [100, new Vector(90, h / 2), new Vector(16, 0), 200]
	let size = 0.94 * Math.min(fluidGridHD.dx, fluidGridHD.dy)
	return [size, fluidSlot(index - 1, fluidGridHD), new Vector(rnd() - 0.5, rnd() - 0.5), 1]
}
var projectileHD = new World(fluidGridHD.count + 1, projectileGenHD, "reflect", "reflect", 0, null, null, null, 30, 12)

// Two blocks crashing head on
// Two solid slabs (hexagonally stacked, touching) fly into each other at the same speed. Their total
// momentum is zero, so a box at the middle shows v -> 0 while T and P shoot up: all the bulk kinetic
// energy has to become thermal, which is the whole point of the measurement.
let crashSize = 15;
let crashSpeed = 12;
let crashCols = 30;
let crashRows = Math.floor((0.7 * window.innerHeight) / (crashSize * 0.866))
let crashPerSlab = crashCols * crashRows
function wallCrashGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	let slab = index < crashPerSlab ? 0 : 1
	let j = index - slab * crashPerSlab
	let col = j % crashCols
	let row = Math.floor(j / crashCols)
	let stagger = (row % 2) * (crashSize / 2)
	let y = h / 2 + (row - crashRows / 2) * crashSize * 0.866
	let x = slab === 0 ? 100 + col * crashSize + stagger : w - 100 - col * crashSize - stagger
	let vx = slab === 0 ? crashSpeed : -crashSpeed
	return [crashSize, new Vector(x, y), new Vector(vx + (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.4), 1]
}
var wallCrash = new World(2 * crashPerSlab, wallCrashGen, "reflect", "reflect", 0, null, null, null, 30, 17)

// Phase Wave
// A row of particles evenly spaced and centred on the screen, released with a speed that grows linearly
// along the row (1 at the first, about 3.95 at the last). The count follows the window width, so the row
// starts and ends symmetrically instead of running off the screen.
let phaseSpacing = 25
let phaseCount = Math.floor((window.innerWidth - 100) / phaseSpacing) + 1
function phaseWaveGen(index) {
	let w = window.innerWidth
	let size = 20
	let mass = 1
	let x0 = (w - (phaseCount - 1) * phaseSpacing) / 2
	let position = new Vector(x0 + index * phaseSpacing, 10)
	let velocity = new Vector(0, 1 + 2.95 * index / (phaseCount - 1))
	return [size, position, velocity, mass]
}
var phaseWave = new World(phaseCount, phaseWaveGen, "reflect", "reflect", 6000)

// Particles fill form lattice domains like a solid crystal
// 515 discs of size 60 fill the screen, in a container with rounded corners. The two groups start at two
// points and meet as crystal domains, the rounded corners (radius of curvature 3 particle diameters) have
// no sharp corner to jam a lattice into, so the rows have to bend round them.
let latticeCount = 515
let latticeSize = 60
let latticeCorner = 3 * latticeSize // radius of curvature
let latticeArc = 10 
function latticeGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	let size = latticeSize
	let mass = 2
	let position = index >= Math.floor(latticeCount / 2) ? new Vector(w / 2 - 100, h / 2) : new Vector(w / 2 + 100, h / 2)
	let velocity = new Vector(rnd() - 0.5, rnd() - 0.5)
	return [size, position, velocity, mass]
}
function latticeWalls(index) {
	let w = window.innerWidth
	let h = window.innerHeight
	let R = latticeCorner
	let corners = [ 
		[w - R, R, -Math.PI / 2],
		[w - R, h - R, 0],
		[R, h - R, Math.PI / 2],
		[R, R, Math.PI],
	]
	let ring = []
	for (const [cx, cy, a0] of corners) {
		for (let i = 0; i <= latticeArc; i++) {
			let a = a0 + (Math.PI / 2) * (i / latticeArc)
			ring.push(new Vector(cx + R * Math.cos(a), cy + R * Math.sin(a)))
		}
	}
	return [ring[index], ring[(index + 1) % ring.length], 0] // anchor size 0: no bumps at the joints
}
var lattice = new World(latticeCount, latticeGen, "reflect", "reflect", 0, 4 * (latticeArc + 1), latticeWalls)

// Concentrated explosion in the middle of the screen
// A tiny, very dense hot core (radius 10), centred on the screen, blows outward at speeds of 20-30 into a calm ambient gas.
// Boxes at different radii show the blast front passing: P and v spike, then T stays high behind it.
let ambientCount = 1100
let coreCount = 300
function explodeGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	let size = 12
	let mass = 1
	if (index < ambientCount) {
		let position = new Vector(rnd() * w, rnd() * h)
		let velocity = new Vector((rnd() - 0.5) * 2, (rnd() - 0.5) * 2)
		return [size, position, velocity, mass]
	}
	let angle = rnd() * 2 * Math.PI
	let radius = 10 * Math.sqrt(rnd()) // uniform over a disc of radius 10
	let position = new Vector(w / 2 + Math.cos(angle) * radius, h / 2 + Math.sin(angle) * radius)
	let speed = 20 + rnd() * 10
	let velocity = new Vector(Math.cos(angle) * speed, Math.sin(angle) * speed) // radially outward
	return [size, position, velocity, mass]
}
var explode = new World(ambientCount + coreCount, explodeGen, "reflect", "reflect")


// Random walk of a large light particle caused by a swarm of tiny dense particles
// One big particle (size 60, mass 5) in a gas of 999 small ones (size 4 to 10). It is hit by small particles
// from every side, and the hits do not quite cancel at any moment, so it is pushed around in a random walk,
// this is brownian motion. Its mean squared displacement grows in proportion to the time, and the heavier
// it is, the smaller the velocity kick of each hit. Put a box around it to see its v jump around while the T
// of the small gas stays the same.
function swarmGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	if (index === 0) {
		let size = 60
		let mass = 5
		let position = new Vector(w / 2 + (rnd() - 0.5) * 50, h / 2 + (rnd() - 0.5) * 120)
		let velocity = new Vector(rnd() - 0.5, rnd() - 0.5)
		return [size, position, velocity, mass]
	} else {
		let size = 4 + rnd() * 6
		let mass = size / 5
		let position = new Vector(rnd() * w, rnd() * h)
		let velocity = new Vector((rnd() - 0.5) * 10.2, (rnd() - 0.5) * 10.2)
		return [size, position, velocity, mass]
	}
}
var swarmWalk = new World(1000, swarmGen, "reflect", "reflect")



// Bernoulli compression and continuity through a nozzle: converging section, straight throat, diverging section.
// Top and bottom of the screen are walls, so all the flow goes through the throat (30% of the height).
// A slow gas (size 16, speed 6) is emitted from the left, with a small spread (every velocity component also
// gets a random part in +-0.4, so the gas has a little temperature) and leaves through the absorbing right side.
// Continuity: in a steady flow the same number of particles pass every cross section per time, so
// rho * v * (height of the channel) is the same everywhere. The throat is narrow, so there the gas must be
// faster or denser than in the wide parts. And Bernoulli: where the gas is faster its pressure is lower, and
// the pressure of the dense slow gas before the throat is what pushes it through. To check it, draw a box over
// the full height before the nozzle, at the throat, and after it, and compare rho * v * height (continuity),
// then compare P and v (Bernoulli).
function nozzleWalls(index) {
    let w = window.innerWidth;
    let h = window.innerHeight;
    let top = [[w * 0.25, -1], [w * 0.45, h * 0.35], [w * 0.55, h * 0.35], [w * 0.75, -1]];
    let side = index < 3 ? 0 : 1;
    let i = index % 3;
    let pt = (p) => new Vector(p[0], side ? h - p[1] : p[1]);
    return [pt(top[i]), pt(top[i + 1])];
}
var nozzle = new World(
    0,
    null,
    {
        left: { size: 16, mass: 1, velocity: 6, rate: 520, spread: 0.4 },
        right: "absorb"
    },
    "reflect",
    0,
    6,
    nozzleWalls
);


// Venturi spray: a fast jet draws a liquid out of a cup
// A thin, slow, blue ambient gas fills the box (the atmosphere, with a little make-up air from the top, it
// is swept away to the right). A fast, narrow, dense jet (size 9, speed 20) runs out of a short pipe on
// the left, just above the floor, over the open top of a cup of slow bigger particles (size 18, a liquid
// at 60% filled fraction). The jet drags the liquid at its surface along with it (momentum exchange),
// and the gas pressure over the cup drops where the jet sweeps the atmosphere away. The liquid is pulled
// out in a stream and carried off as a red spray.
// Measured in the engine (headless runs of this exact world): of the 98 liquid particles, 19 are left in the
// cup after 600 frames (20 s) with the jet on (83, 58, 37, 19 at 150, 300, 450, 600 frames). With the
// jet off (rate 0) 86 are left, that is only the leak by thermal motion, so the jet pulls out about 80
// particles where thermal motion alone loses 12. Put one region over the cup and one over the jet.
let sprayFloor = 0.62 // the floor, as a fraction of the height
let sprayJet = [0.565, 0.61] // the jet runs just above the floor (a particle radius clear of it)
let sprayPort = 0.1 // opening of the cup, as a fraction of the width
let sprayCup = 0.14 // width of the cup
let sprayLiquid = 18
let sprayAir = 10
let sprayFill = 0.6 // filled fraction of the liquid in the cup
let sprayPitch = sprayLiquid * Math.sqrt(Math.PI / 4 / sprayFill) // grid spacing for that filled fraction
let sprayCols = Math.max(1, Math.floor((window.innerWidth * sprayCup - sprayLiquid) / sprayPitch))
let sprayRows = Math.floor((window.innerHeight * (1 - sprayFloor) - sprayLiquid * 2.2) / sprayPitch)
let sprayLiquidCount = sprayCols * sprayRows
let sprayAirCount = Math.round((0.12 * window.innerWidth * window.innerHeight * sprayFloor) / (Math.PI * (sprayAir / 2) ** 2))
function sprayGen(index) {
	let rnd = () => Math.random()
	let w = window.innerWidth
	let h = window.innerHeight
	if (index < sprayLiquidCount) { // the liquid, on a grid inside the cup
		let x = w * (0.5 - sprayCup / 2) + sprayLiquid * 0.6 + (index % sprayCols) * sprayPitch
		let y = h * sprayFloor + sprayLiquid * 1.2 + Math.floor(index / sprayCols) * sprayPitch
		return [sprayLiquid, new Vector(x, y), new Vector((rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8), 1]
	}
	return [sprayAir, new Vector(rnd() * w, sprayAir / 2 + rnd() * (h * sprayFloor - sprayAir)), new Vector((rnd() - 0.5) * 6, (rnd() - 0.5) * 6), 1]
}
function sprayWalls(index) {
	let w = window.innerWidth
	let h = window.innerHeight
	let yf = h * sprayFloor
	let x0 = w * (0.5 - sprayPort / 2)
	let x1 = w * (0.5 + sprayPort / 2)
	let cupL = w * (0.5 - sprayCup / 2)
	let cupR = w * (0.5 + sprayCup / 2)
	let ceiling = h * (sprayJet[0] - 0.012) // the top of the pipe, its floor is the floor
	return [
		[new Vector(-1, yf), new Vector(x0, yf)], // floor, left of the cup
		[new Vector(x1, yf), new Vector(w + 1, yf)], // floor, right of the cup
		[new Vector(cupL, yf), new Vector(cupL, h + 1)], // the cup
		[new Vector(cupR, yf), new Vector(cupR, h + 1)],
		[new Vector(-1, ceiling), new Vector(w * 0.3, ceiling)], // the pipe the jet comes out of
	][index]
}
var venturiSpray = new World(
	sprayLiquidCount + sprayAirCount,
	sprayGen,
	{
		left: { size: 9, mass: 1, velocity: 20, rate: 220, span: sprayJet },
		right: "absorb"
	},
	{
		top: { size: sprayAir, mass: 1, velocity: 1, rate: 150, spread: 3, span: [0.2, 0.8] }, // make-up air
		bottom: "reflect"
	},
	0,
	5,
	sprayWalls,
	null,
	30,
	20
)



// svg airfoil in a wind tunnel
// The top and bottom are solid walls, there is no vacuum above and below; like a physical tunnel.
// results in more of a ground effect than a free flow.
// The gas comes in from the left at speed 6 (an emitter with no capacity, so it never runs out), flows round
// a wing at an angle of 11 degrees, and leaves through the absorbing right side. Put a box above the wing, one
// below, and one in the wake behind it, and compare v and P in each (the arrows show where the gas goes).
const airfoilSVG = `<svg width="311" height="45" viewBox="0 0 311 45" fill="none" xmlns="http://www.w3.org/2000/svg">
	<path d="M67.4443 4.20117C118.122 -3.13517 169.962 1.2647 220.196 10.1484C222.192 10.5014 224.168 10.9915 226.156 11.501C228.139 12.0091 230.139 12.5381 232.156 12.959L232.164 12.96C241.897 14.8285 251.373 17.0267 261.021 19.2676V19.2686C272.894 22.0651 284.724 25.0379 296.509 28.1865V28.1875C298.245 28.6538 301.132 29.3701 303.854 30.0947C305.431 30.5149 306.976 30.9446 308.286 31.3477C305.414 31.4309 302.216 31.4169 298.974 31.3857C294.707 31.3447 290.362 31.2756 286.614 31.3691H286.613C267.598 31.8725 248.593 32.6816 229.604 33.7949L225.806 34.0215C217.058 34.5629 206.862 34.9652 198.192 35.9541L198.18 35.9561L198.168 35.958C194.295 36.5921 180.596 37.8631 176.543 37.8066L176.487 37.8057L176.433 37.8174C175.502 38.014 173.447 38.1966 171.3 38.3506C169.148 38.5049 167.019 38.623 165.855 38.7041H165.854L145.632 40.1406H145.63C126.235 41.6159 106.814 42.723 87.377 43.46H87.375C62.5452 44.4705 35.1215 45.1761 10.749 39.2275C6.38274 38.1619 2.02925 35.709 0.526367 31.3828C1.25136 28.981 2.85631 26.8359 5.04199 24.9082C7.27245 22.941 10.0818 21.2203 13.1035 19.7031C19.1582 16.6631 25.9552 14.4866 30.5264 12.7393C41.8581 8.40804 55.3764 5.94838 67.4443 4.20117Z" fill="white" stroke="black" />
</svg>`
var windTunnel = new World(
	null,
	null,
	{
		left: { size: 16, mass: 1, velocity: 6, rate: 520 },
		right: "absorb"
	},
	"reflect",
	2,
	0,
	null,
	{
		svgPath: airfoilSVG,
		x: window.innerWidth * 0.35,
		y: window.innerHeight / 2,
		scale: 1,
		theta: 11,
		anchor: 0,
		density: 80
	}
);

// High resolution wind tunnel: the same wing in a much finer gas.
// 7px particles instead of 16 (about 5x as many for the same filled fraction), a bigger wing sampled
// with 3x the wall points so the surface is smooth to a particle this small. Heavy: expect well over
// 10000 particles in flight once the tunnel fills.
var windTunnelHD = new World(
	null,
	null,
	{
		left: { size: 7, mass: 1, velocity: 6, rate: 2400 },
		right: "absorb"
	},
	"reflect",
	0,
	0,
	null,
	{
		svgPath: airfoilSVG,
		x: window.innerWidth * 0.3,
		y: window.innerHeight / 2,
		scale: 1.4,
		theta: 11,
		anchor: 0,
		density: 240
	}
);

// Cylinder in a wind tunnel
// A bluff body instead of a wing: the flow separates behind it. Put one box in the free stream and one in
// the wake, the wake box shows lower bulk velocity v and a different pressure P than upstream.
function circleSVG(radius) {
	const d = radius * 2
	return `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" xmlns="http://www.w3.org/2000/svg"><circle cx="${radius}" cy="${radius}" r="${radius}" fill="white" stroke="black"/></svg>`
}
var shapeWake = new World(
	null,
	null,
	{
		left: { size: 8, mass: 1, velocity: 6, rate: 1500 },
		right: "absorb"
	},
	"reflect",
	0,
	0,
	null,
	{
		svgPath: circleSVG(60),
		x: window.innerWidth * 0.3,
		y: window.innerHeight / 2,
		scale: 1,
		theta: 0,
		anchor: 0,
		density: 120
	}
);

// Injector diffusion: a fast jet injected into a mixing chamber that is fed with slow fluid
// A narrow, fast jet (size 18, speed 14) enters from the middle of the left side, like a rocket injector.
// Slow fluid (size 14, speed 3) is fed in from the top and bottom, over the first half of the chamber at
// a high rate. Same mass for both, only the size differs. Fluid that reaches the top or bottom leaves, and
// everything leaves through the absorbing right side. The jet drags the slow fluid with it (shear), the
// fast layer thins out and slows down while the slow fluid speeds up: v and T across the chamber even out.
// Colour is speed, size tells the two fluids apart.
var injectorDiffusion = new World(
	null,
	null,
	{
		left: { size: 18, mass: 1, velocity: 14, rate: 220, span: [0.35, 0.65] },
		right: "absorb"
	},
	{
		top: { size: 14, mass: 1, velocity: 3, rate: 160, span: [0.1, 0.55] },
		bottom: { size: 14, mass: 1, velocity: 3, rate: 160, span: [0.1, 0.55] }
	},
	0
);


// Shape packing
// 331 discs (a hexagonal number, 1+3k(k+1) with k = 10) start at the centre of the container with a small
// random velocity. The container is an svg circle with only 6 sides, so it starts as a hexagon that
// fits them exactly and they settle into a perfect hexagonal crystal. Raise the "path density" slider
// to add sides and the container walks through the polygons towards a circle, the crystal has to
// rearrange as the walls move away from the lattice.
// Fit: with k rings of discs of diameter d the centres span a hexagon of side k*d and the walls stand d/2
// further out, so the container side is L = k*d + d/sqrt(3) (plus 2% slack). A hexagon inscribed in a
// circle has side = radius, so the circle's radius is L. Read the filled fraction off a box (phi), the
// densest possible is pi/(2*sqrt(3)) = 0.9069.
let hexRings = 10
let hexSize = 30
let hexSide = 1.02 * (hexRings * hexSize + hexSize / Math.sqrt(3))
let hexCount = 1 + 3 * hexRings * (hexRings + 1)
function packingSize(count, area, fill) { // disc diameter for N discs to fill a fraction f of an area
	return Math.sqrt((4 * fill * area) / (Math.PI * count))
}
function packingGen(index) {
	let rnd = () => Math.random()
	let position = new Vector(window.innerWidth / 2 + (rnd() - 0.5) * 2, window.innerHeight / 2 + (rnd() - 0.5) * 2)
	let velocity = new Vector((rnd() - 0.5) * 6, (rnd() - 0.5) * 6)
	return [hexSize, position, velocity, 1]
}
var shapePacking = new World(
	hexCount,
	packingGen,
	"reflect",
	"reflect",
	0,
	0,
	null,
	{
		svgPath: circleSVG(hexSide),
		x: window.innerWidth / 2,
		y: window.innerHeight / 2,
		scale: 1,
		theta: 0,
		anchor: 0,
		density: 6
	}
);



// Custom Generator template
// See the "Help me" link above the editor for the full reference.
let ParticleCount = 400
let ConstrainX = "reflect"
let ConstrainY = "reflect"
let CustomFrameRate = 30
let MaxSpeed = 15 // the speed that is drawn fully red
let Trail = 3;
function myGenerator(ParticleIndex) {
	let rnd = () => Math.random();
	let w = window.innerWidth;
	let h = window.innerHeight;
	let size = rnd() * 30 + 10;
	let mass = size / 10;
	let position = new Vector(rnd() * w * 0.8 + 0.1 * w, rnd() * h * 0.8 + h * 0.1);
	let velocity = new Vector((rnd() - 0.5) * 10, (rnd() - 0.5) * 10);
	return [size, position, velocity, mass];
}

let Teeth = 14; 
let jaggedness = 24;
function buildZigzagPerimeter() {
	let w = window.innerWidth;
	let h = window.innerHeight;
	// four corners, walked clockwise
	const edges = [
	];
	const points = [];
	edges.forEach(([from, to]) => {
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const len = Math.hypot(dx, dy);
		const nx = -dy / len; // unit normal, pointing inward
		const ny = dx / len;
		for (let t = 0; t < Teeth; t++) {
			const along = t / Teeth;
			const px = from.x + dx * along;
			const py = from.y + dy * along;
			const inward = (t % 2 === 0) ? 0 : jaggedness; // alternate
			points.push(new Vector(px + nx * inward, py + ny * inward));
		}
	});
	return points;
}

let zigzagPoints = buildZigzagPerimeter();
function zigzagWallGenerator(index) {
	const start = zigzagPoints[index];
	const end = zigzagPoints[(index + 1) % zigzagPoints.length]; // wrap around
	return [start, end];
}

var myWorld = new World(
	ParticleCount,
	myGenerator,
	ConstrainX,
	ConstrainY,
	Trail,
	zigzagPoints.length, 
	zigzagWallGenerator,
	null,
	CustomFrameRate,
	MaxSpeed
);