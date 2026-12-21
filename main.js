ops = {
	sum: (A, B) => {
		return new Vector(A.x + B.x, A.y + B.y)
	},
	difference: (A, B) => {
		return new Vector(A.x - B.x, A.y - B.y)
	},
	dot: (A, B) => {
		return A.x * B.x + A.y * B.y
	},
	cross: (A, B) => {
		return A.x * B.y - A.y * B.x
	},
	magnitude: (A) => {
		return (A.x ** 2 + A.y ** 2) ** (1 / 2)
	},
	scale: (A, s) => {
		return new Vector(A.x * s, A.y * s)
	},
	unit: (A) => {
		const mag = Math.hypot(A.x, A.y)
		if (mag === 0) return new Vector(0, 0)
		return new Vector(A.x / mag, A.y / mag)
	},
	project: (A, B, clamp = false) => {
		const denom = B.x ** 2 + B.y ** 2
		if (denom === 0) return new Vector(0, 0) // Prevents division by zero
		let s = (A.x * B.x + A.y * B.y) / denom
		if (clamp) {
			s = Math.max(0, Math.min(1, s))
		}
		return new Vector(B.x * s, B.y * s)
	},
	intersect: (A1, A2, B1, B2, coordinate = false) => {
		const o1 = (A2.y - A1.y) * (B1.x - A2.x)
			- (A2.x - A1.x) * (B1.y - A2.y)

		const o2 = (A2.y - A1.y) * (B2.x - A2.x)
			- (A2.x - A1.x) * (B2.y - A2.y)

		const o3 = (B2.y - B1.y) * (A1.x - B2.x)
			- (B2.x - B1.x) * (A1.y - B2.y)

		const o4 = (B2.y - B1.y) * (A2.x - B2.x)
			- (B2.x - B1.x) * (A2.y - B2.y)

		const crosses = (o1 * o2 < 0) && (o3 * o4 < 0)
		if (!coordinate) return crosses
		if (!crosses) return null
		const weight = o1 / (o1 - o2)
		return new Vector(
			B1.x + weight * (B2.x - B1.x),
			B1.y + weight * (B2.y - B1.y)
		)
	},
	rotate: (A, theta) => {  // theta must be in radians
		/* [ cost -sint ] [x]
		    [ sint  cost ] [y] */
		//applying linear transformation of a rotation matrix 
		const cos = Math.cos(theta)
		const sin = Math.sin(theta)
		return new Vector(cos * A.x - sin * A.y, sin * A.x + cos * A.y)
	}
}

class Vector {
	constructor(x, y) {
		this.x = x
		this.y = y
	}
	add(v) {
		this.x += v.x
		this.y += v.y
	}
	sub(v) {
		this.x -= v.x
		this.y -= v.y
	}
	mult(s) {
		this.x *= s
		this.y *= s
	}
	rotate(theta) {
		const cos = Math.cos(theta)
		const sin = Math.sin(theta)
		let x = cos * this.x - sin * this.y
		let y = sin * this.x + cos * this.y
		this.x = x
		this.y = y
	}
}
// class absorber {
// 	constructor(start, end, size, mass, rate) {
// 		this.start = start
// 		this.end = end
// 		this.position = position
// 		this.velocity = velocity
// 		this.size = size
// 		this.rate = rate
// 		this.wall = ops.difference(this.end, this.start)
// 	}
// 	display() {
// 		if (typeof stroke !== 'function') return
// 		stroke(255)
// 		strokeWeight(1)
// 		line(this.start.x, this.start.y, this.end.x, this.end.y)
// 	}
// 	absorb(particle) {
// 		if (particle.rigid) return
// 		if (particle.lastcontact === this) return
// 		const index = fruits.indexOf('banana'); // Finds the first 'banana' at index 1

// 		if (index !== -1) {
// 			particles.splice(index, 1); // Removes exactly 1 item at that index
// 		}
// 		particles.remove(particle)
// }
// }
// class emitter {
// 	constructor(start, end, size, mass, rate) {
// 		this.start = start
// 		this.end = end
// 		this.position = position
// 		this.velocity = velocity
// 		this.size = size
// 		this.rate = rate
// 		this.wall = ops.difference(this.end, this.start)
// 	}
// 	display() {
// 		if (typeof stroke !== 'function') return
// 		stroke(255)
// 		strokeWeight(1)
// 		line(this.start.x, this.start.y, this.end.x, this.end.y)
// 	}	
// }
class Wall {
	constructor(start, end, anchorSize = anchor) {
		this.start = start
		this.end = end
		this.wall = ops.difference(this.end, this.start)
		this.direction = ops.unit(this.wall)
		this.normal = new Vector(-this.direction.y, this.direction.x)
		this.length = ops.magnitude(this.wall)
		this.minX = Math.min(start.x, end.x); this.maxX = Math.max(start.x, end.x)
		this.minY = Math.min(start.y, end.y); this.maxY = Math.max(start.y, end.y)
		particles.push(new Particle(anchorSize, this.start, new Vector(0, 0), 1, true))
		particles[particles.length - 1].display()
		particles.push(new Particle(anchorSize, this.end, new Vector(0, 0), 1, true))
		particles[particles.length - 1].display()
		this.momentum = new Vector(0, 0)
	}

	display() {
		if (typeof stroke !== 'function') return
		stroke(255)
		strokeWeight(1)
		line(this.start.x, this.start.y, this.end.x, this.end.y)
		// ellipse(this.start.x, this.start.y, this.end.x - this.start.x, this.end.y - this.start.y)
	}
	bounce(particle) {
		if (particle.rigid) return
		let left = Math.min(particle.ghost.x, particle.position.x)
		let right = Math.max(particle.ghost.x, particle.position.x)
		let top = Math.min(particle.ghost.y, particle.position.y)
		let bottom = Math.max(particle.ghost.y, particle.position.y)
		let minX = Math.min(this.start.x, this.end.x)
		let maxX = Math.max(this.start.x, this.end.x)
		let minY = Math.min(this.start.y, this.end.y)
		let maxY = Math.max(this.start.y, this.end.y)
		if (right < minX - particle.radius || left > maxX + particle.radius) return //bounding box
		if (bottom < minY - particle.radius || top > maxY + particle.radius) return

		// place crossing particles back on the side they started from
		let crossing = ops.intersect(particle.ghost, particle.position, this.start, this.end, true)
		if (crossing) {
			let ghostPos = ops.difference(particle.ghost, this.start)
			let ghostSide = ops.cross(this.wall, ghostPos)
			let currentPos = ops.difference(particle.position, this.start)
			let side = ghostSide > 0 ? 1 : (ghostSide < 0 ? -1 : (ops.dot(currentPos, this.normal) > 0 ? -1 : 1))
			let distance = ops.dot(currentPos, this.normal)
			let correction = ops.scale(this.normal, distance - side * particle.radius)
			particle.position.sub(correction)
			let velocityIntoWall = ops.dot(particle.velocity, this.normal) * side
			if (velocityIntoWall < 0) {
				let delta = ops.scale(this.normal, 2 * ops.dot(particle.velocity, this.normal))
				particle.velocity.sub(delta)
				this.momentum.add(ops.scale(delta, particle.mass)) // impulse handed to the wall
			}
			particle.lastcontact = this
			return
		}

		// push resting particles back to wallsurface surface
		let P = ops.difference(particle.position, this.start)
		let nearest = ops.project(P, this.wall, true)
		let towardWall = ops.difference(nearest, P)
		let distance = ops.magnitude(towardWall)
		if (distance >= particle.radius) return

		let normal
		if (distance > 1e-9) {
			normal = ops.unit(towardWall)
			normal = ops.scale(normal, -1)
		} else {
			let ghostP = ops.difference(particle.ghost, this.start)
			let side = ops.cross(this.wall, ghostP) >= 0 ? 1 : -1
			if (ops.cross(this.wall, P) > 0) side = 1
			normal = ops.scale(this.normal, side)
		}

		let correction = ops.scale(normal, particle.radius - distance)
		particle.position.add(correction)
		let velocityIntoWall = ops.dot(particle.velocity, normal)
		if (velocityIntoWall < 0) {
			let delta = ops.scale(normal, 2 * velocityIntoWall)
			particle.velocity.sub(delta)
			this.momentum.add(ops.scale(delta, particle.mass)) // impulse handed to the wall
		}
		particle.lastcontact = this
	}
}


class Particle {
	constructor(size, position, velocity, mass = 1, rigid = false, trail = [null, null]) {
		this.radius = size / 2
		this.size = size
		this.position = position
		this.mass = rigid ? Infinity : mass
		this.rigid = rigid
		this.velocity = velocity
		this.trail = trail
		this.lastcontact = null
		this.ghost = new Vector(position.x, position.y)
		this.id = Particle.nextId = (Particle.nextId || 0) + 1 // tie-break for equal sizes, see Grid.getNearby
	}
	display() {
		if (typeof noStroke !== 'function') return
		noStroke()
		let speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2)
		const maxSpeed =
			typeof maxParticleSpeed === "number" && maxParticleSpeed > 0
				? maxParticleSpeed
				: 15
		const s = Math.min(speed, maxSpeed)
		let red = lerpBetween(s, 0, maxSpeed, 0, 255)
		let blue = lerpBetween(s, 0, maxSpeed, 255, 0)
		red = Math.max(0, Math.min(255, red))
		blue = Math.max(0, Math.min(255, blue))
		if (this.rigid) fill(255, 255, 0)
		else fill(red, 0, blue)
		ellipse(this.position.x, this.position.y, this.size, this.size)
	}
	move() {
		if (this.position.x > width) {
			this.lastcontact = null
			applyConstraint(this, getConstraintFor("right"), "x", 0)
		} else if (this.position.x < 0) {
			this.lastcontact = null
			applyConstraint(this, getConstraintFor("left"), "x", width)
		}
		if (this.position.y > height) {
			this.lastcontact = null
			applyConstraint(this, getConstraintFor("bottom"), "y", 0)
		} else if (this.position.y < 0) {
			this.lastcontact = null
			applyConstraint(this, getConstraintFor("top"), "y", height)
		}
		if (this.trail[0] !== null && this.trail[1] !== null) {
			this.trail[0] = new Vector(this.position.x, this.position.y)
			this.trail[1] = ops.sum(this.position, ops.scale(this.velocity, -this.trail[2]))
			stroke(255)
			strokeWeight(2)
			line(this.trail[0].x, this.trail[0].y, this.trail[1].x, this.trail[1].y)
		}
		this.position.add(this.velocity)
	}
	collide(other) {
		if (this.rigid && other.rigid) return
		// if (this.lastcontact === other || other.lastcontact === this) return  // consider persistent contact
		let difference = ops.difference(
			other.position,
			this.position
		)
		let hyp = ops.magnitude(difference)

		if (hyp === 0) { // two particles on exactly the same spot would give a NaN normal: nudge one by a hair
			const a = Math.random() * 2 * Math.PI
			difference = new Vector(Math.cos(a) * 1e-6, Math.sin(a) * 1e-6) //why not
			hyp = 1e-6
		}

		let overlap = (hyp - (this.radius + other.radius)) / 2
		if (overlap < 0) {
			let normal = ops.scale(difference, 1 / hyp)
			// this was supposed to be dimensions of mass. and using case A = B, it tells it must be a mean, and using A = Infinity, tells it should be harmonic mean
			let harmonic = 2 / ((1 / this.mass) + (1 / other.mass)) // Not using reduced form because inf mass results in NaN
			if (harmonic === Infinity) harmonic = Math.min(this.mass, other.mass)
			let backoff = ops.scale(normal, overlap)
			this.position.add(ops.scale(backoff, (harmonic / this.mass))) // pauli exclusion ;)
			other.position.sub(ops.scale(backoff, (harmonic / other.mass)))

			let relative = ops.difference(
				this.velocity,
				other.velocity
			)
			let projection = ops.dot(normal, relative)

			if (projection > 0) { // only if heading towards
				let delta = ops.scale(normal, projection)
				this.velocity.sub(ops.scale(delta, (harmonic / this.mass)))
				other.velocity.add(ops.scale(delta, (harmonic / other.mass)))
				// a rigid anchor has infinite mass so its velocity never changes, but it still absorbs the impulse
				if (other.rigid) absorbedMomentum.add(ops.scale(delta, harmonic))
				if (this.rigid) absorbedMomentum.sub(ops.scale(delta, harmonic))
				this.lastcontact = other
				other.lastcontact = this
				collisions += 1
			}

		}

	}
}
class Grid {
	constructor(cellsize) {
		this.cellsize = cellsize
		this.map = new Map()
	}
	clear() {
		this.map.clear()
	}
	insert(particle) {
		const key = Math.floor(particle.position.x / this.cellsize) + "," + Math.floor(particle.position.y / this.cellsize)
		const cell = this.map.get(key)
		if (cell) cell.push(particle)
		else this.map.set(key, [particle])
	}
	getNearby(particle) {
		const cs = this.cellsize
		const reach = buffer * particle.size // contact distance with an equal or smaller particle is at most the size, +slack
		const vx = particle.velocity.x, vy = particle.velocity.y
		const x0 = Math.floor((particle.position.x - reach + Math.min(vx, 0)) / cs)
		const x1 = Math.floor((particle.position.x + reach + Math.max(vx, 0)) / cs)
		const y0 = Math.floor((particle.position.y - reach + Math.min(vy, 0)) / cs)
		const y1 = Math.floor((particle.position.y + reach + Math.max(vy, 0)) / cs)
		const neighbors = []
		for (let x = x0; x <= x1; x++) {
			for (let y = y0; y <= y1; y++) {
				const cell = this.map.get(x + "," + y)
				if (!cell) continue
				for (let i = 0; i < cell.length; i++) {
					const other = cell[i]
					if (other.size < particle.size || (other.size === particle.size && other.id < particle.id)) neighbors.push(other)
				}
			}
		}
		return neighbors
	}
}

//units are simulation units (pixels, frames); Boltzmann constant k = 1.
class Metrics {
	// total mass / box area
	massDensity(inside, box) {
		let mass = 0
		for (const p of inside) mass += p.mass
		return mass / (box.w * box.h)
	}
	// speed of the mass-weighted average velocity (the drift of the whole group)
	bulkVelocity(inside) {
		const u = Metrics.drift(inside)
		return Math.hypot(u.x, u.y)
	}
	// average kinetic energy per particle measured in the drift frame (2D: kT = mean of 1/2 m c^2)
	temperature(inside) {
		if (!inside.length) return 0
		return Metrics.thermalEnergy(inside) / inside.length
	}
	// ideal gas pressure in 2D: P = N k T / A = (total thermal energy) / area
	pressure(inside, box) {
		return Metrics.thermalEnergy(inside) / (box.w * box.h)
	}
	// packing fraction: fraction of the box area covered by particle discs, sum(pi r^2) / A
	packingFraction(inside, box) {
		let covered = 0
		for (const p of inside) covered += Math.PI * p.radius ** 2
		return covered / (box.w * box.h)
	}

	static drift(inside) { // mass-weighted mean velocity vector
		let mass = 0, px = 0, py = 0
		for (const p of inside) {
			mass += p.mass
			px += p.mass * p.velocity.x
			py += p.mass * p.velocity.y
		}
		return mass ? new Vector(px / mass, py / mass) : new Vector(0, 0)
	}
	static thermalEnergy(inside) { // sum of 1/2 m |v - drift|^2, i.e. kinetic energy with the bulk motion removed
		const u = Metrics.drift(inside)
		let e = 0
		for (const p of inside) e += 0.5 * p.mass * ((p.velocity.x - u.x) ** 2 + (p.velocity.y - u.y) ** 2)
		return e
	}
}


let thisWorld = null
let collisions = 0
let isPaused = false
let worldLoading = false
let particles = []
let walls = []
let absorbedMomentum = new Vector(0, 0) // impulse taken by wall anchors and screen-edge reflections
let anchor = 4
let pathdensity = 50
let pathAnchor = 4
let pathScale = 1
let pathoffset = { transform: new Vector(window.innerWidth / 2, window.innerHeight / 2), theta: 0 }
let shapeWalls = []
let shapeCornerParticles = []
let cellsize = 0
let buffer = 1.6 // slack on top of the contact distance
let worldGrid = new Grid(100) // will be updated in initParticles
// let emit = thisWorld.constrainX 

function totalEnergy() {
	energy = 0
	for (let p of particles) {
		if (p.rigid) continue
		energy += 0.5 * p.mass * (p.velocity.x ** 2 + p.velocity.y ** 2)
	}
	return energy
}
function totalMomentum() {
	momentumX = 0
	momentumY = 0
	for (let p of particles) {
		if (p.rigid) continue
		momentumX += p.velocity.x * p.mass
		momentumY += p.velocity.y * p.mass
	}
	for (let w of walls) { // momentum the walls have absorbed, so the total stays constant
		momentumX += w.momentum.x
		momentumY += w.momentum.y
	}
	momentumX += absorbedMomentum.x
	momentumY += absorbedMomentum.y
	return [momentumX, momentumY]
}

function lerpBetween(value, fromLow, fromHigh, toLow, toHigh) {
	return ((value - fromLow) * (toHigh - toLow)) / (fromHigh - fromLow) + toLow
}
function getDist(a, b) {
	return Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y)
}

function wallBetween(a, b, walls) {
	if (a.rigid || b.rigid) return false
	const dx = a.position.x - b.position.x
	const dy = a.position.y - b.position.y
	const touch = (a.size + b.size) / 2
	if (dx * dx + dy * dy >= touch * touch) return false // not touching, collide() does nothing anyway
	const minX = Math.min(a.ghost.x, b.ghost.x), maxX = Math.max(a.ghost.x, b.ghost.x)
	const minY = Math.min(a.ghost.y, b.ghost.y), maxY = Math.max(a.ghost.y, b.ghost.y)
	for (let i = 0; i < walls.length; i++) {
		const w = walls[i]
		if (maxX < w.minX || minX > w.maxX || maxY < w.minY || minY > w.maxY) continue // cheap reject
		if (ops.intersect(a.ghost, b.ghost, w.start, w.end)) return true
	}
	return false
}

function triangulate(colliders, contraints) {
	// for (let i = 0; i < colliders.length; i++) {
	// 	for (let j = i + 1; j < colliders.length; j++) {
	// 		colliders[i].collide(colliders[j]);
	// 	}
	// }

	handleEmitters(colliders)


	for (let i = 0; i < colliders.length; i++) { // save pos at start
		const c = colliders[i]
		if (c.rigid) continue
		c.ghost.x = c.position.x
		c.ghost.y = c.position.y
	}

	for (let i = 0; i < colliders.length; i++) {
		contraints.forEach((constraint) => {
			constraint.bounce(colliders[i])
		})
	}

	for (let i = 0; i < colliders.length; i++) {
		if (colliders[i].rigid) continue
		colliders[i].move()
	}
	if (toRemove.length) {
		const removeSet = new Set(toRemove) // using temp list to not mutate colliders when iterating
		for (let i = colliders.length - 1; i >= 0; i--) {
			if (removeSet.has(colliders[i])) colliders.splice(i, 1)
		}
		toRemove.length = 0
	}
	worldGrid.clear();
	for (let i = 0; i < colliders.length; i++) {
		worldGrid.insert(colliders[i])
	}

	for (let i = 0; i < colliders.length; i++) {
		const p1 = colliders[i]
		const nearby = worldGrid.getNearby(p1) // only smaller (or equal, lower id)
		for (let j = 0; j < nearby.length; j++) {
			if (wallBetween(p1, nearby[j], contraints)) continue
			p1.collide(nearby[j])
		}
	}
	// Repeat final wall passes so a particle pushed through a corner is resolved again
	for (let pass = 0; pass < 3; pass++) {
		let changed = false
		for (let i = 0; i < colliders.length; i++) {
			const c = colliders[i]
			const bx = c.position.x, by = c.position.y
			contraints.forEach((constraint) => {
				constraint.bounce(c)
			})
			if (c.position.x !== bx || c.position.y !== by) changed = true
		}
		if (!changed) break
	}

	for (let i = 0; i < colliders.length; i++) {
		colliders[i].display()
	}
	contraints.forEach((constraint) => constraint.display());
}


function initWalls() {
	walls = []
	absorbedMomentum = new Vector(0, 0)
	// if(thisWorld.containX) {
	// 	walls.push(new Wall(new Vector(-1, 0), new Vector(-1, window.innerHeight)))
	// 	walls.push(new Wall(new Vector(window.innerWidth + 1, 0), new Vector(window.innerWidth + 1, window.innerHeight)))
	// }
	// if(thisWorld.containY) {
	// 	walls.push(new Wall(new Vector(0, -1), new Vector(window.innerWidth, -1)))
	// 	walls.push(new Wall(new Vector(0, window.innerHeight + 1), new Vector(window.innerWidth, window.innerHeight + 1)))
	// }
	{
		const W = window.innerWidth, H = window.innerHeight
		const edges = {
			left: [new Vector(-1, -1), new Vector(-1, H + 1)],
			right: [new Vector(W + 1, -1), new Vector(W + 1, H + 1)],
			top: [new Vector(-1, -1), new Vector(W + 1, -1)],
			bottom: [new Vector(-1, H + 1), new Vector(W + 1, H + 1)],
		}
		for (const side in edges) {
			if (getConstraintFor(side) === "reflect") walls.push(new Wall(edges[side][0], edges[side][1]))
		}
	}
	if (thisWorld.wallCount && thisWorld.wallGenerator) {
		for (let k = 0; k < thisWorld.wallCount; k++) {
			let [start, end, anchorSize] = thisWorld.wallGenerator(k)
			walls.push(new Wall(start, end, anchorSize))
		}
	}
	refillEmitter(thisWorld.constrainX)
	refillEmitter(thisWorld.constrainY)
	handleInteractions()
	renderPath()
}

function initParticles() {
	particles = []
	let count = thisWorld.particleCount || 0;
	for (let k = 0; k < count; k++) {
		let [size, position, velocity, mass] = thisWorld.particleGenerator(k);
		particles.push(new Particle(size, position, velocity, mass, false, thisWorld.trailLength ? [position, position, thisWorld.trailLength] : [null, null, 0]));
	}

	cellsize = getMeanParticleSize(thisWorld) * buffer;
	worldGrid.cellsize = cellsize;

}

function populateIntersections(newWall) {
	if (newWall) {
		for (const other of walls) {
			if (other === newWall) continue
			const intersection = ops.intersect(newWall.start, newWall.end, other.start, other.end, true)
			if (!intersection) continue
			particles.push(new Particle(anchor, intersection, new Vector(0, 0), 1, true))
			particles[particles.length - 1].display()
		}
		return
	}
	// rebuild all intersections only on setup/restart
	for (let i = 0; i < walls.length; i++) {
		for (let j = i + 1; j < walls.length; j++) {
			const intersection = ops.intersect(walls[i].start, walls[i].end, walls[j].start, walls[j].end, true)
			if (!intersection) continue
			particles.push(new Particle(anchor, intersection, new Vector(0, 0), 1, true))
			particles[particles.length - 1].display()
		}
	}
}

// Average particle diameter of a world;only to pick the grid cell size.
// mean because outlier sizes wouldn't considerably affect typical performance
function getMeanParticleSize(world) {
	if (!world) return 10;
	const sizes = [];
	if (typeof world.particleGenerator === "function" && world.particleCount > 0) {
		for (let k = 0; k < world.particleCount; k++) {
			let [size] = world.particleGenerator(k);
			sizes.push(size);
		}
	}
	const checkEmitterConfig = (config) => {
		if (!config || typeof config !== "object") return;
		if (config.size !== undefined) sizes.push(config.size);
		["left", "right", "top", "bottom"].forEach(side => {
			if (config[side] && typeof config[side] === "object" && config[side].size !== undefined) sizes.push(config[side].size);
		});
	};
	checkEmitterConfig(world.constrainX);
	checkEmitterConfig(world.constrainY);
	if (!sizes.length) return 10;
	const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
	return Math.max(mean, 4);
}

function setup() {
	let cnv = createCanvas(window.innerWidth, window.innerHeight)
	cnv.id('mycanvas')
	colorMode(RGB, 255)
	if (panelOpen) cnv.elt.classList.add('panel-open')
	handleInteractions()
	populateIntersections()
	renderPath()
}

function draw() {
	background(4, 8, 12)
	if (!thisWorld || worldLoading) return
	triangulate(particles, walls)
	if (boxes.length) {
		measureBoxes()
		if (typeof handleBoxes === "function") handleBoxes("frame") // ui.js draws it
	}
}

function startSimulation(world) {
	console.log("Note: momentum handed to walls/anchors/edges is tallied, so totalMomentum() includes it")
	const changingWorld = thisWorld !== world
	if (changingWorld) {
		clearShapeWalls()
		const imported = document.getElementById("imported-svg-container")
		if (imported) imported.innerHTML = ""
		const label = document.getElementById("svg-import-label")
		if (label) label.textContent = "No SVG selected"
		const clearBtn = document.getElementById("svg-clear-btn")
		if (clearBtn) clearBtn.style.display = "none"
		const section = document.getElementById("shape-section")
		if (section) section.classList.remove("visible")
	}
	thisWorld = world
	collisions = 0
	isPaused = false
	worldLoading = true
	Promise.resolve()
		.then(() => loadWorldSvgShape(world))
		.catch((e) => { console.warn("svg load failed:", e) })
		.then(() => {
			console.log("World loaded:", world)
			if (thisWorld !== world) return // a diff world was selected before loading
			try {
				initWalls()
				initParticles()
				if (thisWorld.maxSpeed) {
					window.maxParticleSpeed = thisWorld.maxSpeed
					const slider = document.getElementById("max-speed")
					const label = document.getElementById("max-speed-value")
					if (slider) slider.value = thisWorld.maxSpeed
					if (label) label.textContent = thisWorld.maxSpeed
				}
				if (typeof frameRate === 'function') frameRate(thisWorld.frameRate || 30)
				if (typeof loop === 'function') loop()
				updatePlayPauseBtn()
				handleInteractions()
				populateIntersections()
				renderPath()
			} finally {
				worldLoading = false
			}
		})
}
function handlePlayPause() {
	handleInteractions()
	isPaused = !isPaused
	if (isPaused) window.noLoop()
	else window.loop()
	updatePlayPauseBtn()
	console.log("Momentum:" + totalMomentum() + " Energy:", totalEnergy())
}

function handleRestart() {
	if (thisWorld) {
		startSimulation(thisWorld)
	}
}

function updatePlayPauseBtn() {
	const label = document.getElementById("play-label")
	label.textContent = isPaused ? "Play" : "Pause"
}
function windowResized() {
	resizeCanvas(window.innerWidth, window.innerHeight)
	if (typeof handleBoxes === "function") handleBoxes("resize")
}


// boxes = [{ x, y, w, h, vals: [], drift }]
let boxes = []
const boxMetrics = [ // marker + function, each gets (particles inside, box) and returns a number
	{ label: "T", fn: Metrics.prototype.temperature },
	{ label: "P", fn: Metrics.prototype.pressure },
	{ label: "v", fn: Metrics.prototype.bulkVelocity },
	{ label: "ρ", fn: Metrics.prototype.massDensity },
	{ label: "φ", fn: Metrics.prototype.packingFraction },
]
function measureBoxes() {
	for (const b of boxes) {
		const inside = []
		const x2 = b.x + b.w, y2 = b.y + b.h
		for (let i = 0; i < particles.length; i++) {
			const p = particles[i]
			if (p.rigid) continue // skip wall anchors
			if (p.position.x >= b.x && p.position.x <= x2 && p.position.y >= b.y && p.position.y <= y2) inside.push(p)
		}
		for (let k = 0; k < boxMetrics.length; k++) b.vals[k] = boxMetrics[k].fn(inside, b)
		b.drift = Metrics.drift(inside) // bulk velocity vector, drawn as the arrow
	}
}

let interactionsInit = false;
function handleInteractions() {
	if (interactionsInit) return;
	interactionsInit = true;
	let dragged = false
	let start = null
	const isUIElement = (target) => !!(target && target.closest && target.closest('#panel, #toggle-btn'))

	window.addEventListener("mousedown", (e) => {
		if (isUIElement(e.target)) {
			start = null
			dragged = false
			return
		}
		if (e.ctrlKey) { // ctrl + drag: measurement box
			start = null
			dragged = false
			return
		}
		start = new Vector(e.clientX, e.clientY)
		dragged = false
	})
	document.addEventListener("mousemove", () => {
		dragged = true
	})

	window.addEventListener("mouseup", (e) => {
		if (!start || !dragged) { start = null; return }
		const end = new Vector(e.clientX, e.clientY)
		walls.push(new Wall(start, end))
		walls[walls.length - 1].display()
		populateIntersections(walls[walls.length - 1])
		start = null
	})
	window.addEventListener("keydown", (e) => {
		const tag = (e.target && e.target.tagName) || ""
		if (tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return
		if (e.key === " ") {
			e.preventDefault()
			handlePlayPause()
		} else if (e.key === "r") {
			handleRestart()
		}
	});
}

// window constraints handling

let toRemove = [] // store the dead

function getConstraintFor(side) {
	if (!thisWorld) return "reflect"
	const axisValue = (side === "left" || side === "right") ? thisWorld.constrainX : thisWorld.constrainY
	if (typeof axisValue === "string") return axisValue
	if (axisValue && typeof axisValue === "object") {
		if (Object.prototype.hasOwnProperty.call(axisValue, side)) return axisValue[side]//pick common or specific axis
		return axisValue
	}
	return "reflect"
}

function applyConstraint(particle, constraint, axis, wrapTarget) {
	if (constraint && typeof constraint === "object") {
		toRemove.push(particle) //emitter  also absorbs particles
		return
	}
	if (constraint === "reflect") {
		absorbedMomentum[axis] += 2 * particle.mass * particle.velocity[axis] // screen edge takes the impulse
		particle.velocity[axis] = -particle.velocity[axis]
		// Avoid treating the reflected position as a new frame-long movement
		particle.ghost.x = particle.position.x
		particle.ghost.y = particle.position.y
	} else if (constraint === "wrap") {
		particle.position[axis] = wrapTarget
		// The wrapped position is the current position, not a crossing this frame
		particle.ghost.x = particle.position.x
		particle.ghost.y = particle.position.y
	} else if (constraint === "absorb") {
		toRemove.push(particle)
	}
	//ignore rest
}

function emitParticle(side, config) { //spawn normal to emittor
	const size = config.size || 10
	const mass = config.mass || 1
	const speed = config.velocity === undefined ? 5 : config.velocity
	const span = config.span || [0, 1] //span in ratio
	const t = span[0] + Math.random() * (span[1] - span[0])
	let position, velocity
	if (side === "left") {
		position = new Vector(0, t * height)
		velocity = new Vector(speed, 0)
	} else if (side === "right") {
		position = new Vector(width, t * height)
		velocity = new Vector(-speed, 0)
	} else if (side === "top") {
		position = new Vector(t * width, 0)
		velocity = new Vector(0, speed)
	} else {
		position = new Vector(t * width, height)
		velocity = new Vector(0, -speed)
	}
	const spread = config.spread || 0 // thermal energy
	if (spread) {
		velocity.x += (Math.random() - 0.5) * 2 * spread
		velocity.y += (Math.random() - 0.5) * 2 * spread
	}
	return new Particle(size, position, velocity, mass, false, thisWorld.trailLength ? [position, position, thisWorld.trailLength] : [null, null, 0])
}


function handleEmitters(colliders) { //rmit per frame
	if (!thisWorld) return
	const fps = thisWorld.frameRate || 30
		;["left", "right", "top", "bottom"].forEach((side) => {
			const constraint = getConstraintFor(side)
			if (!constraint || typeof constraint !== "object") return
			if (constraint.emitted === undefined) constraint.emitted = 0
			if (constraint.accum === undefined) constraint.accum = 0
			const capacity = constraint.capacity === undefined ? Infinity : constraint.capacity
			const rate = constraint.rate || 0
			if (rate <= 0 || constraint.emitted >= capacity) return
			constraint.accum += rate / fps
			while (constraint.accum >= 1 && constraint.emitted < capacity) {
				constraint.accum -= 1
				constraint.emitted += 1
				colliders.push(emitParticle(side, constraint))
			}
		})
}

function refillEmitter(axisValue) {
	if (!axisValue || typeof axisValue !== "object") return
		;["left", "right", "top", "bottom"].forEach((side) => {
			if (axisValue[side] && typeof axisValue[side] === "object") {
				axisValue[side].emitted = 0
				axisValue[side].accum = 0
			}
		})
	if (axisValue.rate !== undefined || axisValue.capacity !== undefined || axisValue.velocity !== undefined || axisValue.size !== undefined) {
		axisValue.emitted = 0
		axisValue.accum = 0
	}
}





//// svg handling

function getActiveShapeElement() {
	const imported = document.getElementById("imported-svg-container")
	if (!imported || imported.childElementCount === 0) return null
	return imported.querySelector("path, rect, circle, ellipse, line, polyline, polygon")
}

function clearShapeWalls() {
	shapeWalls.forEach(w => {
		const wi = walls.indexOf(w)
		if (wi !== -1) walls.splice(wi, 1)
	})
	shapeCornerParticles.forEach(p => {
		const pi = particles.indexOf(p)
		if (pi !== -1) particles.splice(pi, 1)
	})
	shapeWalls = []
	shapeCornerParticles = []
}

function renderPath() {
	clearShapeWalls()

	const path = getActiveShapeElement()
	if (!path || typeof path.getTotalLength !== "function") return

	const thetaRad = (pathoffset.theta % 360) * Math.PI / 180
	const length = path.getTotalLength()
	const resolution = pathdensity
	const scale = pathScale

	const rawPoints = []
	let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
	for (let i = 0; i <= resolution; i++) {
		const p = path.getPointAtLength((i / resolution) * length)
		if (isNaN(p.x) || isNaN(p.y)) continue
		rawPoints.push(p)
		if (p.x < minX) minX = p.x
		if (p.x > maxX) maxX = p.x
		if (p.y < minY) minY = p.y
		if (p.y > maxY) maxY = p.y
	}
	if (rawPoints.length === 0) return
	const centerX = (minX + maxX) / 2
	const centerY = (minY + maxY) / 2

	const points = []
	let lineStart = null
	let lastPoint = null

	for (const p of rawPoints) {
		const current = new Vector((p.x - centerX) * scale, (p.y - centerY) * scale)
		current.rotate(thetaRad)
		current.add(pathoffset.transform)

		if (!lineStart) {
			lineStart = current
			points.push(current)
			lastPoint = current
			continue
		} if (points.length === 1) {
			points.push(current)
			lastPoint = current
			continue
		}

		const v1 = ops.difference(lastPoint, lineStart)
		const v2 = ops.difference(current, lastPoint)
		const angle1 = Math.atan2(v1.y, v1.x)
		const angle2 = Math.atan2(v2.y, v2.x)

		if (Math.abs(angle1 - angle2) < 0.01) {
			points[points.length - 1] = current
		} else {
			lineStart = lastPoint
			points.push(current)
		}
		lastPoint = current
	}

	function addShapeWall(a, b) {
		const w = new Wall(a, b, pathAnchor)
		walls.push(w)
		shapeWalls.push(w)
		shapeCornerParticles.push(...particles.slice(-2))
	}

	for (let i = 0; i < points.length - 1; i++) {
		addShapeWall(points[i], points[i + 1])
	}
	if (points.length > 2) {
		addShapeWall(points[points.length - 1], points[0])
	}
}

function isInlineSvgMarkup(str) {
	return typeof str === "string" && /^\s*<\s*(\?xml|svg)/i.test(str)
}



function applySvgMarkup(svgText) {
	const container = document.getElementById("imported-svg-container")
	if (!container) return false
	const parser = new DOMParser()
	const sanitized = String(svgText).replace(/<(\s+)(\/?)(\s*)([a-zA-Z])/g, "<$2$4")
	const doc = parser.parseFromString(sanitized, "image/svg+xml")
	const svgEl = doc.querySelector("svg")
	if (!svgEl || doc.querySelector("parsererror")) return false
	container.innerHTML = ""
	container.appendChild(svgEl)
	return true
}

function loadWorldSvgShape(world) {

	const config = ((shape) => {
		if (!shape) return null
		if (typeof shape === "string") return { svgPath: shape }
		if (typeof shape === "object" && shape.svgPath) return shape
		return null
	})(world && world.svgPath)
	if (!config) return Promise.resolve()

	const reveal = () => {
		if (config.x !== undefined) pathoffset.transform.x = config.x
		if (config.y !== undefined) pathoffset.transform.y = config.y
		if (config.theta !== undefined) pathoffset.theta = config.theta
		if (config.scale !== undefined) pathScale = config.scale
		if (config.density !== undefined) pathdensity = config.density
		if (config.anchor !== undefined) pathAnchor = config.anchor

		importedSvgName = ((path) => {
			if (isInlineSvgMarkup(path)) return "Generator SVG"
			const parts = String(path).split("/")
			return parts[parts.length - 1] || String(path)
		})(config.svgPath)

		const label = document.getElementById("svg-import-label")
		if (label) label.textContent = importedSvgName
		const clearBtn = document.getElementById("svg-clear-btn")
		if (clearBtn) clearBtn.style.display = "inline-flex"
		const section = document.getElementById("shape-section")
		if (section) section.classList.add("visible")
		if (typeof syncShapeSliders === "function") syncShapeSliders()
	}

	const fail = (reason) => {
		if (typeof showError === "function") showError("Couldn't load this world's SVG shape: " + reason)
		else console.warn("Couldn't load world SVG shape:", reason)
	}

	try {
		if (isInlineSvgMarkup(config.svgPath)) {
			if (applySvgMarkup(config.svgPath)) reveal()
			else fail("the SVG markup couldn't be parsed")
			return Promise.resolve()
		}

		return fetch(config.svgPath)
			.then((res) => res.text())
			.then((text) => {
				if (applySvgMarkup(text)) reveal()
				else fail("the fetched file wasn't valid SVG")
			})
			.catch((err) => fail(err && err.message ? err.message : "the file couldn't be fetched"))
	} catch (err) {
		fail(err && err.message ? err.message : String(err))
		return Promise.resolve()
	}
}


let prevCollisions = 0
setInterval(() => {
	const el = document.getElementById("collision-count")
	if (!el) return
	const formatted = collisions.toLocaleString()
	el.textContent = formatted
	if (collisions !== prevCollisions) {
		el.classList.add("bump")
		setTimeout(() => el.classList.remove("bump"), 300)
		prevCollisions = collisions
	}
}, 120)