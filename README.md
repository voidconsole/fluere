# [Fluid Engine](https://voidconsole.github.io/fluere)
<br>

![banner](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107795683-66851d.png)

<br>
A 2D particle simulator that runs in a browser tab. No physics library, no fluid solver, no Navier–Stokes anywhere in the code.

The only rule in the whole engine is this: two discs touch, they bounce. A disc hits a wall, it bounces. That's it. Everything else you see (pressure, flow through a nozzle, a wake behind a wing, a shockwave through a liquid, crystals) is not programmed. It falls out of those two rules and a few thousand particles.

On top of the engine there are:

- 16 ready-made experiments (nozzle, wind tunnel, projectile into a fluid, a paint-sprayer, crystal packing, ...)
- a code editor where you write your own particle generator
- a tool where you ctrl+drag a box on the fluid and read density, bulk velocity, temperature, pressure and packing fraction off it, live

Everything is vanilla JavaScript on a p5 canvas.<br>
[Try Now](https://voidconsole.github.io/fluere)

Or, read [the journal](https://github.com/voidconsole/fluere/blob/void/journal.md).

<br>
<br>

---

# Why?


January 2025. I was watching a leaf come off a twig in a cold breeze. It swayed, twisted into a spin, came down in a slow spiral. I'd been reading about fluid mechanics, so I thought about the air carrying it, the thing the Navier–Stokes equations describe. The air doesn't know any of that. It's molecules hitting molecules. Somehow that makes a leaf dance.

So I wanted to build it. Not use a fluid library, not copy a formula. Make atoms, make them collide, and see if anything even close to a fluid shows up.

That's the whole project, and it comes down to one question:

> **Can mere particles, just through collisions, become a fluid through emergence?**

And I made one more rule for myself. No textbooks, no looking up formulas. Every piece of physics in here I derived from the code and the raw conservation laws, so I know why each line exists. Where I did check against known physics (the ideal gas law, the hexagonal packing limit, continuity) it was after, as a test, not as a source.

<br>
<br>

---

# How I test the question


Looking at it and saying "that looks like a fluid" is not evidence. I did that for a year and I'm not proud of it. So there is a ladder, and every experiment sits on a rung:

1. **Looks like it.** Colours move like a fluid. This is the weakest rung. Fine for finding ideas, but useless for proving them.
2. **Behaves like it.** The right thing happens when you change a setting. Pinch a channel and the gas speeds up. Hit it and a wave goes through.
3. **Measures like it.** Draw a region, read numbers, and the numbers obey a law I did not put in. Continuity, the ideal gas law, momentum balance.
4. **Predicts like it.** Derive something on paper first, run it, and it matches. (Mostly not there yet. This is where the project is going.)

Every experiment below is tagged with what rung it reached. `[measured]` means I put a region on it and have numbers. `[seen]` means I watched it and wrote down what happened.

<br>
<br>

---

# Architecture

```mermaid
flowchart TD
    Journal["journal.md<br/>Design notes, experiments, and results"] -. documents .-> System

    subgraph System["Fluere working system"]
        direction TD

        subgraph Page["Browser page — index.html"]
            Browser[Browser opens page]
            Markup["HTML controls<br/>panel, editor, SVG input,<br/>metric help, collision badge"]
            P5["p5.js library"]
            Browser --> Markup
            Browser --> P5
        end

        subgraph Sources["Script loading order"]
            Generators["particleGenerators.js<br/>World class + predefined experiments"]
            Engine["main.js<br/>physics engine + p5 callbacks"]
            UI["ui.js<br/>controls, editor, SVG import,<br/>measurement-box overlay"]
            P5 --> Generators --> Engine --> UI
        end

        subgraph Experiments["World definitions"]
            World["World configuration<br/>particle generator, constraints,<br/>emitters, walls, SVG, FPS, colour scale"]
            BuiltIn["Prebuilt worlds<br/>wind tunnel, nozzle, spray,<br/>packing, projectile, lattice, etc."]
            CodeCopies["Editable experiment source<br/>GENERATOR_CODES + custom template"]
            Generators --> World
            World --> BuiltIn
            UI --> CodeCopies
        end

        subgraph Startup["Startup and experiment selection"]
            DOMReady["DOMContentLoaded"]
            List["Render experiment list<br/>and bind sliders / controls"]
            Random["Choose a starter experiment"]
            Select["selectGenerator"]
            Editor["Open code in editor"]
            SelectedWorld["Look up matching<br/>prebuilt World object"]

            UI --> DOMReady
            DOMReady --> List --> Random --> Select
            Select --> Editor
            Select --> SelectedWorld
        end

        subgraph UserPaths["User interaction paths"]
            Pick["Choose an experiment"] --> Select
            Edit["Edit code, then Save and Play"] --> Validate{"Valid World declaration<br/>and evaluated successfully?"}
            Validate -- Yes --> CustomWorld["Custom World object"]
            Validate -- No --> Error["Show editor error"]

            SVGFile["Import an SVG file"] --> SVGParse{"Valid SVG?"}
            SVGParse -- Yes --> SVGDOM["Place SVG in hidden<br/>imported-svg container"]
            SVGParse -- No --> Error

            ShapeControls["Change shape density, size,<br/>anchor size, position, rotation"] --> RenderPath
            CanvasDraw["Drag on canvas"] --> ManualWall["Create manual Wall<br/>and intersection anchors"]
            BoxDraw["Ctrl-drag on canvas"] --> Boxes["Create measurement region"]
            Playback["Play, pause, restart,<br/>spacebar, R"] --> PlaybackControl["Control p5 loop or<br/>restart current world"]
        end

        SelectedWorld --> Start
        CustomWorld --> Start

        subgraph LoadWorld["World setup — main.js"]
            Start["startSimulation world"]
            SVGWorld{"World includes<br/>an SVG shape?"}
            LoadShape["Parse inline SVG<br/>or fetch SVG file"]
            InitWalls["initWalls<br/>reflective edges, generated walls,<br/>manual/SVG walls, rigid anchors"]
            InitParticles["initParticles<br/>call particleGenerator for each particle"]
            GridSize["Choose spatial-grid cell size<br/>from mean particle size"]
            Configure["Set frame rate, colour scale,<br/>reset counters, start p5 loop"]

            Start --> SVGWorld
            SVGWorld -- Yes --> LoadShape --> InitWalls
            SVGWorld -- No --> InitWalls
            InitWalls --> InitParticles --> GridSize --> Configure
        end

        SVGDOM --> RenderPath
        LoadShape --> RenderPath

        subgraph SVGWalls["SVG-to-wall conversion"]
            RenderPath["renderPath"]
            Sample["Sample active SVG path"]
            Transform["Center, scale, rotate,<br/>and translate points"]
            Simplify["Merge near-collinear segments"]
            ShapeWalls["Create Wall segments<br/>plus rigid endpoint anchors"]

            RenderPath --> Sample --> Transform --> Simplify --> ShapeWalls
        end

        ShapeWalls --> InitWalls
        ManualWall --> InitWalls

        subgraph FrameLoop["p5 simulation frame — draw → triangulate"]
            Draw["draw<br/>clear canvas"]
            Emit["Emit particles from<br/>configured edge emitters"]
            Ghost["Save each movable particle's<br/>pre-frame ghost position"]
            PreWalls["Initial wall-resolution pass"]
            Move["Move non-rigid particles<br/>and apply edge constraints"]
            Cleanup["Remove absorbed particles"]
            Grid["Rebuild spatial grid"]
            Candidates["Find nearby candidate pairs<br/>using local grid cells"]
            Guard["Skip a pair when a wall<br/>lies between them"]
            Collisions["Resolve particle collisions<br/>and velocity exchange"]
            FinalWalls["Up to three final wall passes<br/>to settle corner corrections"]
            Render["Display particles and walls"]

            Configure --> Draw
            PlaybackControl --> Draw
            Draw --> Emit --> Ghost --> PreWalls --> Move --> Cleanup
            Cleanup --> Grid --> Candidates --> Guard --> Collisions --> FinalWalls --> Render --> Draw
        end

        subgraph State["Shared simulation state"]
            Particles["particles<br/>moving + rigid anchor particles"]
            Walls["walls<br/>edge, generated, SVG, manual"]
            Physics["Vector, Particle, Wall,<br/>Grid, Metrics"]
            Counters["collision count +<br/>wall / anchor momentum"]
        end

        InitParticles --> Particles
        InitWalls --> Walls
        Physics --> FrameLoop
        Particles --> FrameLoop
        Walls --> FrameLoop
        Collisions --> Counters
        Counters --> Markup

        subgraph Measurements["Live measurements"]
            Measure["measureBoxes<br/>find particles inside each region"]
            Metrics["Compute T, P, v, density,<br/>packing fraction, drift vector"]
            Overlay["ui.js draws measurement<br/>boxes, values, and velocity arrows"]

            Boxes --> Measure
            Render --> Measure
            Measure --> Metrics --> Overlay
        end

        Markup --> Pick
        Markup --> Edit
        Markup --> SVGFile
        Markup --> ShapeControls
        Markup --> CanvasDraw
        Markup --> BoxDraw
        Markup --> Playback
    end
```

## Files


| File | Job |
|---|---|
| `index.html` | the page. Loads p5, then the three scripts below in this order. Holds the side panel and the help window. |
| `particleGenerators.js` | the `World` class and every experiment. A world is just initial conditions: how many particles, where they start, what the walls and edges do. |
| `main.js` | the engine. Vectors, particles, walls, the collision grid, the frame loop, the measurement maths. All the physics is here and only here. |
| `ui.js` | the panel, the experiment menu, the code editor, the help window, and the region tool (drawing, tinting, readouts). No physics. |

The rule I kept: **`main.js` knows nothing about the screen furniture, `ui.js` knows nothing about physics.** `main.js` computes the numbers for each region (`measureBoxes`), `ui.js` only draws them.

<br>
<br>

---

## The engine

```mermaid
flowchart TD
    Frame[Frame: triangulate] --> Emit[Handle emitters]
    Emit --> Ghost[For each movable particle:<br/>ghost = position at frame start]
    Ghost --> PreWall[Wall pass before movement]
    PreWall --> Move[Move each movable particle]
    Move --> Grid[Clear and rebuild spatial grid]
    Grid --> Nearby[For each particle:<br/>get nearby smaller particles,<br/>or equal-sized particles with lower ID]
    Nearby --> WallBetween[Check whether a wall separates<br/>the two candidate particles]
    WallBetween --> Separated{Wall between them?}
    Separated -- Yes --> Nearby
    Separated -- No --> Collide[Run particle-particle collision]
    Collide --> FinalWalls[Run up to 3 final wall passes]
    FinalWalls --> Stable{No particle moved<br/>during this pass?}
    Stable -- No, passes remain --> FinalWalls
    Stable -- Yes or 3 passes used --> Render[Display particles and walls]

    %% Particle-particle logic
    Collide --> Rigid{Both particles rigid?}
    Rigid -- Yes --> Nearby
    Rigid -- No --> Overlap{Circles overlap?}
    Overlap -- No --> Nearby
    Overlap -- Yes --> Separate[Compute normal and harmonic mass;<br/>separate overlapping positions]
    Separate --> Approach{Moving toward each other?}
    Approach -- No --> Nearby
    Approach -- Yes --> Exchange[Exchange normal velocity components;<br/>record contact and collision]
    Exchange --> Momentum[If one is rigid,<br/>add impulse to absorbedMomentum]
    Momentum --> Nearby

    %% Particle-wall logic
    PreWall --> WallBounce[Wall.bounce particle]
    FinalWalls --> WallBounce
    WallBounce --> Movable{Particle is rigid?}
    Movable -- Yes --> Return[Return]
    Movable -- No --> Bounds{Particle ghost-to-current box<br/>overlaps expanded wall box?}
    Bounds -- No --> Return
    Bounds -- Yes --> Crossing{Ghost-to-current path<br/>crosses wall segment?}

    Crossing -- Yes --> PutBack[Move particle to its original side,<br/>exactly one radius from wall]
    PutBack --> ReflectCrossing{Velocity points into wall?}
    ReflectCrossing -- Yes --> Reflect[Reflect normal velocity;<br/>add impulse to wall momentum]
    ReflectCrossing -- No --> Contact[Record lastcontact]
    Reflect --> Contact
    Contact --> Return

    Crossing -- No --> Resting{Current position is<br/>closer than its radius?}
    Resting -- No --> Return
    Resting -- Yes --> PushOut[Push particle out to<br/>the wall surface]
    PushOut --> ReflectResting{Velocity points into wall?}
    ReflectResting -- Yes --> Reflect
    ReflectResting -- No --> Contact

    %% Wall-between guard
    WallBetween --> Touching{Particles currently touch?}
    Touching -- No --> Separated
    Touching -- Yes --> SegmentTest{Their ghost positions' line<br/>intersects a wall?}
    SegmentTest -- Yes --> Separated
    SegmentTest -- No --> Collide
```

This happens every single frame, in order. The order is very important:

```
draw()
 └─ triangulate(particles, walls)
     1. handleEmitters        spawn new particles from emitting edges
     2. save ghosts           every particle remembers where it was at the start of the frame
     3. wall pass             check ghost -> position against every wall
     4. move                  position += velocity
     5. remove                absorbed particles leave
     6. rebuild grid          bucket particles into cells
     7. pair loop             for each particle, test the smaller ones nearby (wall in between? skip)
     8. wall pass x3          fix anything pushed into or through a wall by step 7
     9. display
 └─ measureBoxes()             numbers for each region, only if you drew any
```

Edges of the screen: `reflect` builds a real wall one pixel outside the screen, `wrap` loops the particle round, `absorb` deletes it, and an emitter object `{size, mass, velocity, rate, span, spread, capacity}` spawns new ones.

<br>
<br>

---

# Core


Four things hold the whole engine up: the collision, the wall, the grid that makes it fast enough, and the measurement. Here is each one derived from scratch.

<br>
<br>

---

## 1. Two discs colliding



The first time I tried this (May 2025) I got stuck for three weeks. I watched videos of two balls colliding and filled notebook pages with arrows. What finally worked is below.

Two discs at positions $\mathbf{x}_1, \mathbf{x}_2$ with radii $r_1, r_2$ touch when

$$|\mathbf{x}_2 - \mathbf{x}_1| \le r_1 + r_2$$

The direction between the centres is the only direction a smooth disc can push along:

$$\hat{n} = \frac{\mathbf{x}_2 - \mathbf{x}_1}{|\mathbf{x}_2 - \mathbf{x}_1|}$$

How fast they approach along it:

$$u = (\mathbf{v}_1 - \mathbf{v}_2)\cdot\hat{n}$$

Only act if $u > 0$ (they're moving toward each other). Everything sideways to $\hat{n}$ is untouched, because a smooth disc can't push sideways. So it's a 1D collision along $\hat{n}$, and for equal masses a 1D collision just swaps the normal velocities:

$$\mathbf{v}_1' = \mathbf{v}_1 - u\hat{n}, \qquad \mathbf{v}_2' = \mathbf{v}_2 + u\hat{n}$$

Check it conserves what it should. Momentum: I subtract $u\hat n$ from one, add it to the other, the sum doesn't change. Energy, with $\boldsymbol{\delta} = u\hat n$:

$$|\mathbf{v}_1-\boldsymbol\delta|^2 + |\mathbf{v}_2+\boldsymbol\delta|^2 - |\mathbf{v}_1|^2 - |\mathbf{v}_2|^2 = -2(\mathbf{v}_1-\mathbf{v}_2)\cdot\boldsymbol\delta + 2|\boldsymbol\delta|^2 = -2u^2 + 2u^2 = 0$$

<br>
<br>

---

## 2. Different masses: the harmonic mean



For unequal masses I scale each change: $\mathbf{v}_1' = \mathbf{v}_1 - \frac{k}{m_1}\boldsymbol\delta$ and $\mathbf{v}_2' = \mathbf{v}_2 + \frac{k}{m_2}\boldsymbol\delta$. I needed $k$.

- Momentum: $m_1 \Delta\mathbf{v}_1 = -k\boldsymbol\delta$ and $m_2\Delta\mathbf{v}_2 = +k\boldsymbol\delta$. They cancel for any $k$. So momentum doesn't pick $k$.
- Dimensions: $k/m$ has to be dimensionless, so $k$ is a mass.
- Equal masses $m$: I need $k/m = 1$, so $k = m$. So $k$ is some mean of the two masses.
- A wall is a particle with infinite mass. Light particle $m$ against $M\to\infty$ must bounce back with its normal velocity flipped, which needs $k/m = 2$. So $k \to 2m$ as $M \to \infty$.

Arithmetic mean goes to infinity. Geometric goes to infinity. Only the harmonic mean works:

$$k = \frac{2}{\frac{1}{m_1}+\frac{1}{m_2}} \;\xrightarrow{\,m_2\to\infty\,}\; 2m_1$$

And it's exactly the elastic condition: the normal approach speed after the collision is $u' = u - k\left(\frac{1}{m_1}+\frac{1}{m_2}\right)u = u - 2u = -u$. It flips, with nothing lost.

I tried all three means in a sim with a lot of light particles and one heavy one. Arithmetic and geometric blew up. Harmonic held. (I derived the answer before I tried it, the test was just to be sure.) This is also why a wall can be built from particles of infinite mass, with no special case.

```js
let harmonic = 2 / ((1 / this.mass) + (1 / other.mass))
this.velocity.sub(delta.scale(harmonic / this.mass))
other.velocity.add(delta.scale(harmonic / other.mass))
```

When discs overlap I push them apart along $\hat n$ by the overlap, weighted by the same harmonic factor, so the lighter one moves more.

<br>
<br>

---

## 3. Walls



A wall is a line segment from $S$ to $E$. A disc of radius $r$ touches it when its centre is closer than $r$.

The distance from a point $P$ to the wall line is a 2D cross product. With unit direction $\hat d$ and $P-S$:

$$\text{dist} = \hat{d}\times(P-S) = d_x (P-S)_y - d_y (P-S)_x$$

The sign tells which side the disc is on. That one number replaced a pile of projection and triangle-inequality code (July 2026).

A bounce is a reflection with a rigid wall, which is the "infinite mass" case from above: $\mathbf{v}' = \mathbf{v} - 2(\mathbf{v}\cdot\hat n)\hat n$. The wall gets the impulse. I store it on the wall (`wall.momentum += m·δ`), because otherwise momentum leaks out of the system at every wall, and with no ledger I could not tell a leak from a bug.

### Tunnelling

The engine is not continuous. It runs at 30 frames per second. A disc moving 15 px per frame can be on one side of a wall in one frame and the other in the next, and never "touch" it. I spent June to November on this.

What finally worked:

1. Keep the **ghost**: where the particle was at the start of the frame, not position plus velocity (that fails when a dense region shoves it).
2. Draw the segment from ghost to current position. If it crosses the wall, it tunnelled.
3. Crossing is tested by orientation. Segments $AB$ and $CD$ cross if and only if $C,D$ are on opposite sides of line $AB$ and $A,B$ are on opposite sides of line $CD$. The side of a point is the sign of

$$\text{Orient}(P_1,P_2,P_3) = (y_2-y_1)(x_3-x_2) - (x_2-x_1)(y_3-y_2)$$

4. If it crossed, put the particle back on the side it started from, one radius off the wall, and flip its velocity if it's still heading in.
5. Do three wall passes at the end of the frame, because the order of fixes interacts.

Rigid anchor particles sit at wall endpoints and wherever two walls cross, so there are no gaps at the joints.

### Reflect is a wall

For a long time "reflect" on the screen edge just flipped velocity when a disc's *centre* passed the edge. Discs sat half outside the screen, and the impulse of the bounce went nowhere. Now every reflecting edge is a real wall one pixel outside the screen, built by the same code as every other wall. Discs stay fully on screen, and the impulse goes to the ledger.

### Energy through a wall

A wall with dense hot gas on one side and cool gas on the other, and when the cool particles touched the wall they shot off. Energy was going through the wall.

I reproduced it. A wall, 700 hot particles on one side (energy per particle about 75) and 400 cold on the other (0.3), no particle crossing. After 300 frames the cold side had gone from 0.3 to 9.9 and the hot side had lost the same energy.

Cause: the hot gas pressing on a particle can shove it to the far side of the thin wall (the overlap fix in the collision just moves it). It then collides with cold particles on that side before the wall pass puts it back. Energy goes through.

Fix: a touching pair only collides if there's no wall between where the two particles were at the *start of the frame* (the ghosts). After the fix both sides hold exactly steady for 300 frames (75.9 and 0.33), collision counts in other experiments are unchanged, and frame time is the same within noise.

<br>
<br>

---

## 4. The grid



Checking every pair is $O(N^2)$. At 10,000 particles that's 50 million pair checks a frame. So the screen is cut into cells and each particle only tests the cells around it.

The catch was mixed sizes. My cell was 1.6× the biggest particle, so one size-100 ball in a gas of size-8 discs made every cell enormous. My first fix was a separate list for big particles. It worked and I hated it. The real mistake was that every particle looked as far as the biggest one could reach.

The clean version: two discs touch only if their centres are within $\frac{d_1+d_2}{2}$, which is at most the larger diameter. So

- a pair is found from the **larger** particle (equal sizes: the lower id), and it only looks as far as `1.6 × its own size`
- a small particle never looks past its own size
- the cell size is only a speed knob (I use the mean size), correctness doesn't depend on it

I tested it against brute force on random mixes of sizes, including 7 next to 100. No contact pair missed, none found twice.

<br>
<br>

---

## 5. Measuring: the region tool



Everything above makes the fluid. This part is how I stopped fooling myself. Hold `Ctrl`, drag a box, and a particle belongs to it if its centre is inside. All in simulation units (pixels, frames), with Boltzmann's constant set to 1.

**Density.** $\rho = \sum m / A$.

**Packing fraction.** $\varphi = \sum \pi r^2 / A$. The most that equal discs can reach is the hexagonal lattice. With spacing $d$ each disc owns a hexagonal cell of area $\frac{\sqrt3}{2}d^2$, and the disc is $\frac{\pi}{4}d^2$:

$$\varphi_{max} = \frac{\pi d^2/4}{(\sqrt3/2)\,d^2} = \frac{\pi}{2\sqrt3} = 0.9069$$

A region reading above that means something is overlapping.

**Bulk velocity.** The velocity of the centre of mass, $\mathbf{u} = \sum m\mathbf{v} / \sum m$. Mass-weighted because total momentum is $M\mathbf{u}$, so $\mathbf{u}$ is the one velocity that carries the same momentum as the whole group.

**Temperature.** A jet moving at 20 px/frame is not hot, only the random part is heat. Split every velocity into bulk plus the rest, $\mathbf{v} = \mathbf{u} + \mathbf{c}$:

$$\sum\tfrac12 m v^2 = \sum\tfrac12 m(\mathbf u+\mathbf c)^2 = \tfrac12 M u^2 + \mathbf u\cdot\sum m\mathbf c + \sum\tfrac12 m c^2$$

The cross term has $\sum m\mathbf c = \sum m\mathbf v - M\mathbf u = 0$, so it dies. What's left is bulk energy plus thermal energy. A 2D gas has two quadratic degrees of freedom and each carries $\tfrac12 kT$, so $\langle\tfrac12 mc^2\rangle = kT$ and

$$T = \frac{\sum \tfrac12 m c^2}{N}$$

**Pressure.** I derived this off the wall bounce I already had. A particle hitting a wall with velocity component $v_x$ hands over $2mv_x$. In time $dt$, the particles that reach a stretch of wall of length $\ell$ are those in a slab of thickness $v_x\,dt$, which is $n v_x\,dt\,\ell$ of them. Only half move toward the wall:

$$\text{force per length} = \tfrac12 \, n\,\langle 2m v_x\cdot v_x\rangle = n m\langle v_x^2\rangle$$

In 2D and isotropic, $\langle v_x^2\rangle = \langle c^2\rangle/2$, so

$$P = n\langle\tfrac12 mc^2\rangle = nkT = \frac{NkT}{A}$$


**see the bugs section:** It only counts motion, not discs pushing on each other.



<br>
<br>

---

# [Run it](https://voidconsole.github.io/fluere)


| Do this | Result |
|---|---|
| top-right button | open the panel: experiments, code editor, sliders |
| click an experiment | load it |
| `Space` | pause / play |
| `R` | restart (clears walls you drew) |
| click and drag on the canvas | draw a wall |
| `Ctrl` + drag | draw a measurement region (ρ, v, T, P, φ), as many as you like |
| `Esc` | remove all regions |
| Import SVG | use any SVG path as a wall; the "path density" slider sets how many wall points, so lowering it turns a circle into a polygon |
| max speed slider | the speed that is drawn fully red, each experiment sets its own |
| Custom generator | write your own world. The Help window describes the `World` constructor, and other code objects |

An experiment is one line:

```js
new World(particleCount, particleGenerator, constrainX, constrainY,
          trail, wallCount, wallGenerator, shape, frameRate, maxSpeed)
```

A generator returns `[size, position, velocity, mass]` for particle number `index`. Edges can be `"reflect"`, `"wrap"`, `"absorb"`, or an emitter `{ size, mass, velocity, rate, span, spread, capacity }`.

`rnd()` can be used to generate a uniform [0,1) distribution. 


<br>
<br>

---

# Experiments


The reason each of these exists is the main question. They're ordered by how much they say about it.

<br>
<br>

---

## Wind Tunnel `[measured]`

**Why:** air flowing over a wing is the most famous fluid result there is. If particles make a fluid, this should look like one.


**Setup:** a gas of size-16 discs emitted from the left at speed 6, flowing round a wing (an imported SVG) at 11°, out through an absorbing right side. Top and bottom are walls.

**What I saw:** this is the experiment where I first used the region tool (before I added $\varphi$ to the readout). Boxes around the wing gave numbers for density, bulk velocity, temperature and pressure, and it was the happiest moment of that month: for the first time I could say I'd watched a fluid emerge (an ideal kinetic gas, for now) with data and not by looking at it.
![https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/175-1796470387655-0552l2.jpg](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/175-1796470387655-0552l2.jpg)

| where | $\rho$ | bulk speed | $T$ | $P$ |
| --- | --- | --- | --- | --- |
| inflow (far left) | `2.80e-3` | 6.00 | `1.18e-6` | `3.31e-9` |
| in front of the wing | `2.46e-3` | 5.74 | 0.17 | `4.28e-4` |
| stagnation / leading edge | `3.52e-3` | 4.63 | 0.58 | `2.06e-3` |
| above the wing | `2.12e-3` | 5.36 | 0.80 | `1.69e-3` |
| below the wing | `2.97e-3` | 5.13 | 0.97 | `2.87e-3` |
| right behind the wing (wake) | `6.92e-4` | 5.95 | 0.16 | `1.14e-4` |
| farther down the wake | `6.60e-4` | 5.57 | 0.46 | `3.01e-4` |
| top (farther downstream) | `2.92e-3` | 5.73 | 0.25 | `7.22e-4` |
| bottom (under the wing) | `3.03e-3` | 5.62 | 0.38 | `1.16e-3` |

The incoming beam is cold ($T = 1.18\text{e-}6$, essentially zero random motion). The moment it hits the wing, directed speed converts into random motion: speed drops from 6.00 to 4.63 at the leading edge while temperature jumps five orders of magnitude. Below the wing the gas compresses and holds higher pressure (`2.87e-3`) than above it (`1.69e-3`). Behind the wing the density collapses to `6.92e-4`—roughly a quarter of the inflow.

The top and bottom took three tries. Absorbing edges meant a vacuum above and below, so there was no outside pressure pushing the displaced gas back over the wing. Emitters on top and bottom pushed way too many particles. Walls contain the flow like a real tunnel, and it behaves more like ground effect than free flight. A free flow needs ambient air all round, which needs very small particles and a huge room to diffuse into, which needs a better computer than mine.

**Why it supports the question:** pressure, velocity and temperature fields around a body, from nothing but bouncing discs.

<br>
<br>

---

## Wind Tunnel HD `[measured]`

**Why:** the regular one has big particles and a coarse wing surface. Smaller particles should give a cleaner picture.

**Setup:** 7 px discs, a bigger wing with 3× the wall points so the surface is smooth for a particle that small, 10,000+ particles in flight.

**What I saw:** something that wasn't visible in the regular one. A skewed, curved, triangular boundary of stagnant gas starting from the wingtip. When I raised the temperature of the incoming gas, the edges of that triangle got straighter and the triangle narrowed (with a higher velocity).

![https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107799009-q8pslh.png](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107799009-q8pslh.png)

![https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/Screenshot-2026-12-05-212451.png](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/Screenshot-2026-12-05-212451.png)
With regions spread across the tunnel:

| where | $\varphi$ | $\rho$ | bulk speed | $T$ | $P$ |
| --- | --- | --- | --- | --- | --- |
| inflow (far left) | 0.65 | 0.02 | 6.00 | `1.80e-5` | `3.05e-7` |
| above leading edge | 0.57 | 0.01 | 4.93 | 1.48 | 0.02 |
| on leading edge | 0.62 | 0.02 | 4.16 | 2.45 | 0.04 |
| below leading edge | 0.88 | 0.02 | 4.24 | 2.21 | 0.05 |
| below mid-wing | 0.78 | 0.02 | 4.20 | 2.95 | 0.06 |
| below trailing edge | 0.82 | 0.02 | 4.73 | 1.85 | 0.04 |
| above mid-wing | 0.72 | 0.02 | 5.27 | 0.91 | 0.02 |
| trailing-edge wake | 0.18 | `4.79e-3` | 5.54 | 0.32 | `1.53e-3` |
| downstream exit (top) | 0.46 | 0.01 | 6.27 | 0.16 | `1.90e-3` |
| downstream exit (bottom) | 0.50 | 0.01 | 6.43 | 0.18 | `2.41e-3` |

The pattern is sharper than the low-res tunnel. Underneath the wing the packing fraction climbs to 0.88 (just shy of the 0.9069 hexagonal limit) and pressure peaks at 0.06—three times the pressure above the mid-wing (0.02). Directly behind the trailing edge the fluid thins out to $\varphi = 0.18$ and $P = 1.53\text{e-}3$.

**Why it supports the question:** I didn't program a wake. A structure with a shape and a temperature dependence appeared at higher resolution, and the pressure differential across the wing showed up cleanly in the numbers.

---
## Nozzle `[measured]`

**Why:** the continuity equation and Bernoulli. Pinch a channel and the fluid has to speed up, and its pressure has to drop. If hard discs do that on their own, that's the clearest test I know.

**Setup:** a slow, nearly cold beam (size 16, speed 6, spread 0.4) is emitted into a converging section, a straight throat (30% of the height) and a diverging section. Top and bottom are walls.

**What happens:** the beam hits the converging walls and piles up into a dense gas. Its directed energy turns into random motion ($T$ goes up). Through the throat the random motion turns back into directed motion, and the gas comes out fast and sparse. Dense, slow and hot becomes fast and cooler.

![https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107791371-wr8vyl.png](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107791371-wr8vyl.png)

Measured with four boxes along the channel:

| where | $\varphi$ | $\rho$ | bulk speed | $T$ | $P$ |
| --- | --- | --- | --- | --- | --- |
| before the nozzle (converging entry) | 0.84 | `4.18e-3` | 1.79 | 6.18 | 0.03 |
| at the throat | 0.53 | `2.62e-3` | 7.17 | 3.93 | 0.01 |
| diverging section | 0.32 | `1.58e-3` | 9.02 | 2.68 | `3.28e-3` |
| after (farther downstream) | 0.20 | `1.00e-3` | 9.14 | 0.58 | `5.78e-4` |

**Continuity.** On a separate run, I counted the net number of particles crossing a vertical line per frame at 9 positions along the channel, x = 0.1 to 0.9 of the width:

`5.21, 5.20, 5.20, 5.17, 5.17, 5.17, 5.17, 5.17, 5.16`

Constant to about 1%. And $\rho v A$ from the regions (number density × bulk speed × channel height) gives 5.2 before, 4.9 at the throat, 5.6 after. The throat is 3.3× narrower, the speed 5× higher, the density 1.7× lower. Continuity holds, and I never put it in.

**Why it supports the question:** this is the cleanest one. A conservation law of fluid mechanics came out of colliding discs to within 1%.


<br>
<br>

---

## Venturi Spray `[measured]`


**Why:** a paint sprayer. A fast jet of air over the top of a cup of liquid pulls the liquid out. I wanted to see whether low pressure plus drag could do that with only discs.

**Setup:** a thin, slow ambient gas fills the box. A narrow, dense jet (size 9, speed 20) comes out of a short pipe just above a floor, over the open top of a cup of slow, bigger particles (size 18, 60% filled).

**What I measured:** over 600 frames (20 s) the cup goes from 98 liquid particles to 19 with the jet on (83, 58, 37, 19 at 150, 300, 450, 600 frames). With the jet off it goes to 86, which is only the leak from thermal motion. So the jet draws out about 80 particles where thermal motion alone loses 12. The liquid is blue (slow) and turns red as the jet carries it off.

**What failed first.** The first version was the nozzle with a hole in the throat floor and a reservoir below. It drew out almost nothing, the same as with the jet off. The reason: the flow in the throat is dense but slow, the fast gas after the throat is sparse, and a sparse jet has almost nothing to collide with, so it can't drag liquid along. Low pressure alone isn't enough, the liquid also has to be hit. Two things pull the liquid out in the version that works: the jet drags the liquid's surface along (momentum exchange), and it sweeps the air from over the cup so the pressure there is lower than the pressure pushing from below.

![Spray](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107822040-e72dvt.png)
![Spray](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107824293-6go638.png)

<br>
<br>

---

## Projectile `[measured]`


**Why:** back in April 2026 I wanted something I'd seen with my own finger: push an object through a liquid covered in fine powder and you see vortices curl off on either side. My particles were too big for that then. I still got something good when a dense pack of fast particles hit a lot of slow fluid. I scaled it to 10,000 particles, ran at 1 fps, and waited. The particles barely moved outward and curled back after the hit. It might have been confirmation bias, but it looked like the outer layer of a vortex.

**Setup:** a size-100, mass-100 ball at speed 12 into a fluid of size-25 discs on a perfect grid (no jitter, nothing overlaps at t = 0).

**Projectile HD:** a mass-200 ball at speed 16 into about 12,000 discs, each 94% of its grid cell so they're as tight as the grid allows. A shockwave travels through the fluid as the ball strikes it, with higher pressure and temperature, and the grid dissolves before the ball reaches it. It takes about 180 ms a frame in the headless engine, the heaviest experiment in the project.

![Projectile](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107809369-o3uqs1.png)
![Projectile](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107812131-2ibhh3.png)
![Projectile](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107816125-h4ylqq.png)
![Projectile](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/13/176-1797107818992-18gbuq.png)

<br>
<br>

---

## Injector Diffusion `[seen]`


**Why:** mixing of a fast and a slow fluid, which is what a rocket injector does.

**Setup:** a narrow fast jet (size 18, speed 14) from the middle third of the left side. Two slow streams (size 14, speed 3) injected from the top and bottom over the first half. Same mass, only the size differs, so size shows which fluid is which and colour shows the speed. The right side absorbs.

**What I saw:** the jet drags the slow fluid along (a shear layer), the fast layer thins and slows down, and the slow fluid speeds up. Before I added `span` to emitters, this was a wall of fast gas hitting a wall of slow gas over the whole height, which was a mess.

<br>
<br>

---

## Shape Packing `[measured]`


**Why:** when you fill a container with discs, do they find the densest packing on their own?

**Setup:** a circle SVG with only 6 sides is a hexagon, and it fits 331 discs exactly (a hexagonal number, $1+3k(k+1)$ with $k=10$). With $k$ rings of discs of diameter $d$ the centres span a hexagon of side $kd$, and the walls must stand $d/2$ outside each edge, which is an apothem, so the container side is

$$L = kd + \frac{d}{\sqrt3}$$

(plus 2% slack so it doesn't jam). The discs start at the centre with a small random velocity and settle. Raise the path density and the container walks through the polygons toward a circle, and the crystal has to rearrange.

**What I saw:** most shapes settle into hexagonal arrangements with fault lines or vacancy defects. A circle was the most interesting, since occasionally it settled into radial arrangements. Only triangles, hexagons and rhombuses can pack perfectly, and the particle counts that do it are hexagonal and triangular numbers. Even at the perfect number and size, large counts often didn't settle perfectly. I think they settle onto other nearby equilibria. Restarting or rotating the hexagon fixed it.

Then something strange. Resize the circle (smaller, bigger) and the initially radial explosion gains a net curl, angular momentum about the circle's centre that nothing put there. It was much stronger when I raised the anchor size and rotated the circle: the walls act like a rough surface and pull the neighbouring particles along.

![Packing](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/11/25/172-1795610194035-n3svle.png)
![Packing](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/11/25/172-1795610195998-wa9la5.png)
![Packing](https://github-production-user-asset-6210df.s3.amazonaws.com/152626693/718823104-e80a897a-7cf3-4422-b3aa-bf8d0728ec0d.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAVCODYLSA53PQK4ZA%2F20261221%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261221T192433Z&X-Amz-Expires=300&X-Amz-Signature=345433581cf95e98c7ea7704f7ad0030d1336bad137b926d8ce92d23443071a0&X-Amz-SignedHeaders=host&response-content-type=image%2Fpng)

<br>
<br>

---

## Crystal Lattice `[seen]`


**Why:** I wanted to see if a solid shows up. Matter is a lattice, so if it's not just fluid-like but also solid-like, the engine is doing more than I told it to.

**Setup:** 515 discs of size 60 start at two points and fill the screen, inside a container with rounded corners (radius of curvature 3 particle diameters, built from 44 short walls). A sharp corner is where a lattice jams, a round one makes the rows bend.

**What I saw:** June 2026, my first run: I generated 1000 particles at one spot and they filled the screen, slowly rearranging into lattices, almost always hexagons, with rapid wiggling in place. Separate domains with boundaries between them. A hole the rest of the particles surrounded as if a particle was there, a vacancy defect. Shockwaves travelling across the whole screen. Kept long enough, most of it becomes one large lattice, sometimes domains remain. With the new rounded container, the particles have initial thermal energy, so if they don't settle into a hexagonal packing they move the gaps around until they do, and it's a different show every time.

![Lattice](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/legacy/image%2010.png)
![Lattice](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/legacy/image%2012.png)

---


## Blowover `[measured]`

**Why:** fast gas over slow gas. Does the fast layer drag the slow one along?

**Setup:** a red layer at speed 20 above a blue gas at speed 2, with the x edges wrapping.

**What I measured:** boxes on the top (fast), bottom (slow) and right interface, early and then later:

| box | $\rho$ | bulk speed | $T$ | $P$ | $\varphi$ |
| --- | --- | --- | --- | --- | --- |
| top (early) | `3.62e-4` | 19.48 | 4.53 | `1.64e-3` | 0.11 |
| bottom (early) | `3.89e-4` | 1.99 | 0.05 | `1.80e-5` | 0.12 |
| interface (early) | `4.84e-4` | 2.00 | 0.04 | `1.97e-5` | 0.15 |
| top (later) | `3.72e-4` | 18.17 | 10.31 | `3.84e-3` | 0.12 |
| bottom (later) | `5.88e-4` | 4.07 | 11.13 | `6.55e-3` | 0.18 |
| interface (later) | `2.42e-4` | 5.54 | 14.98 | `3.63e-3` | 0.08 |

The top slows down (19.48 → 18.17) while the bottom and interface get dragged forward (1.99 → 4.07 and 2.00 → 5.54). Meanwhile temperature climbs everywhere as shear turns directed motion into random motion—from 0.04 to 14.98 at the interface. That is momentum exchange and viscous heating by collisions, and I never wrote viscosity.

I dropped Energy Line (a stripe of fast gas inside slow gas) because it was the same demo as this one—though the quick run I measured showed the same thing even more starkly: at 78 collisions the fast stripe was at $v = 18.69, T = 10.42$ inside a cold gas at $v = 2.00, T = 0.04$; by 11,130 collisions the two boxes had nearly equalised ($v = 4.07, T = 16.77$ vs $v = 2.93, T = 17.31$).

I tried to make this a pressure demo (Bernoulli: a fast jet has lower pressure than the gas around it) with a cold jet in a hot gas. The maths was fine and the picture was wrong. Colour is speed, and for the pressure to be higher the surrounding gas had to move faster in the random sense, so it drew a red slow region around a blue jet. The pressure side of this idea is the Venturi Spray now, where it's visible.

<br>
<br>

---

## Heat Wave `[seen]`


**Why:** a pressure wave from a density step, and a heat front.

**What the setup really does** (it's in the comments of the code too): the position is random over the whole screen, but a particle that lands in x < 500 is moved right by 400. So everything ends up at x > 400, and the strip from 400 to 900 is twice as dense as the gas beyond it. Particles are big (size 50), x velocity is `rnd()*10`, which is forward-biased, so the gas drifts right (the comment in the code says so), and y velocity is ±0.5. The dense strip expands into the sparse gas.

<br>
<br>

---

## Wall Crash `[seen]`


**Why:** no scientific reason, it looks sick. But it has a clean prediction: two equal slabs at equal and opposite speeds have zero total momentum, so a region in the middle should read bulk velocity near 0 while T and P go up. All the bulk kinetic energy has to become heat. I haven't put a region on it to confirm.

**Setup:** two hexagonal slabs of size-15 discs (30 columns wide), speed 12 each, head-on. Max speed set to 17 because the fastest pieces are thrown out at about 40.

<br>
<br>

---

## Explosion `[measured]`


**Why:** my first explosion was a crude asymmetric mess into a vacuum. A blast wave needs a gas to push.

**Setup:** a core of radius 10 with 100 particles at high outward speed into a calm ambient gas of 800 (900 total). It starts heavily overlapped, so it also pushes itself apart.

**What I measured:** three snapshots as the blast front expands into the undisturbed boxes:
![https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/175-1796470398950-0238ie.jpg](https://cdn.jsdelivr.net/gh/voidconsole/assets/2026/12/05/175-1796470398950-0238ie.jpg)
| stage (collisions) | box | $\rho$ | bulk speed | $T$ | $P$ | $\varphi$ |
| --- | --- | --- | --- | --- | --- | --- |
| **99** | ambient (left) | `3.26e-4` | 0.25 | 0.28 | `8.99e-5` | 0.06 |
| **99** | above core | `5.16e-4` | 0.07 | 0.33 | `1.70e-4` | 0.09 |
| **99** | core | `3.36e-3` | 6.07 | 82.22 | 0.28 | 0.59 |
| **405** | ambient (left) | `3.26e-4` | 0.21 | 0.27 | `8.95e-5` | 0.06 |
| **405** | above core (front) | `1.55e-3` | 8.58 | 23.99 | 0.04 | 0.27 |
| **405** | core (evacuated) | `2.72e-4` | 2.71 | 2.75 | `7.49e-4` | 0.05 |
| **2,798** | left (front reached) | `5.80e-4` | 2.01 | 7.56 | `4.39e-3` | 0.10 |
| **2,798** | above core | `1.41e-4` | 1.05 | 2.37 | `3.34e-4` | 0.02 |
| **2,798** | core | `1.82e-4` | 2.18 | 1.54 | `2.80e-4` | 0.03 |

At 99 collisions the core is hot ($T = 82.22$, $P = 0.28$) and the box just above it hasn't noticed yet ($T = 0.33$). By 405 collisions the front slams through the upper box—pressure jumps more than 200× (`1.70e-4` → `0.04`), bulk speed leaps from 0.07 to 8.58—while the centre empties out behind it ($\varphi$ drops from 0.59 to 0.05). By 2,798 collisions the wave has reached the left ambient box ($T$ up from 0.28 to 7.56) and the centre is sparse and cooling.

<br>
<br>

---

## Swarm Walk `[unmeasured]`


**Why:** Brownian motion. One big particle (size 60, mass 5) in a gas of 999 small ones. The hits from small particles don't quite cancel at any moment, so the big one random-walks. This is how Einstein showed atoms are real.

**Not done:** the prediction is that the mean squared displacement grows in proportion to time. I haven't measured it. It needs a position log, not a region.

<br>
<br>

---

## Phase Wave `[seen]`


**Setup:** a row of 45 particles evenly spaced across the full width, released straight down with a speed that grows along the row (1 at one end to about 3.95 at the other), with a long trail so you see the paths. They are spaced wider than a disc and only move vertically, so they never touch: each one is just a ball bouncing between the floor and the ceiling with its own period. The row falls out of phase. It's the baseline with no collisions at all, a picture of the motion before collisions turn it into anything.

<br>
<br>

---

# Progression


How it grew. Every row is an entry in my journal.

| When | What happened |
|---|---|
| Jan–Mar 2025 | The leaf. Opened a blank file, wrote a `Vector` class and a `Particle` class. Built my own DIV-based renderer because I didn't want a canvas library doing it for me. [voidconsole/custom-canvas](https://github.com/voidconsole/custom-canvas)|
| Feb–Mar 2025 | 1D collisions. Two balls head-on, then a Newton's cradle. Drew frames by hand to find the answer. [voidconsole/collision](https://github.com/voidconsole/collision) |
| May 2025 | **First 2D collision**, after three weeks of failing. Relative velocity, normal, projection, subtract from one, add to the other. [voidconsole/collision](https://github.com/voidconsole/collision) |
| 24 May 2025 | An accidental bug: moved a condition from a child loop to a parent. Two particles stayed locked at a fixed distance, and if one was hit sideways the pair spun, with no angular velocity in the code. A third was attracted to it. I archived it as "quantum mode" and it still bothers me. [voidconsole/collision](https://github.com/voidconsole/collision) |
| Apr–May 2026 | A thousand DIVs 60 times a second couldn't be rendered, so moved to a native canvas. First free-moving gases, `blowover`, `energyline`, the `World` class and menu. |
| 4 May 2026 | I flipped the sign of the "only if approaching" check by mistake and particles stuck together like they had cohesion. The seed of the cohesivity idea. |
| 14–26 Jun 2026 | Mass, the harmonic mean derivation, rigid bodies as infinite mass, random-walk and lattice worlds, trails. |
| 15 Jun 2026 | Lattices, domains, vacancy defects out of 1000 discs. |
| 29 Jun–1 Jul 2026 | Walls. First by projection, then by 2D cross product. |
| Jul–Aug 2026 | Tunnelling, round one. Wall backoff stopped slow particles trespassing. A "ghost" at position plus velocity reduced fast tunnelling and didn't kill it (names got so bad I called it a ghostbusters novel). Then line intersection by orientation, a sequential vs simultaneous solver fight (I tried to rebuild the collision as non-destructive accumulation and dropped it: it was jittery and worse in crowded regions), and anchors at wall joints. |
| 20 Sep 2026 | First funnel, pipe and wing experiments. I saw pressure, speed and continuity qualitatively for the first time, and it was the best thing I'd seen all month. |
| 22 Sep 2026 | SVG paths become walls, sampled at a chosen density. |
| 13 Nov 2026 | Spatial grid instead of checking all pairs. |
| 20 Nov 2026 | Tunnelling finally eliminated: ghost-to-position segment, orientation test, three passes, and search radius that grows with velocity. |
| 25 Nov 2026 | Total containment, so shape packing. |
| 4–5 Dec 2026 | **Region tool.** Density, velocity, temperature, pressure, packing fraction, read off the fluid. Wall momentum ledger. The first time I had numbers. |
| 9 Dec 2026 | Reflect becomes a wall. Emitters get `span` and `spread`. Grid rebuilt around the larger particle of each pair. New experiments (projectile, nozzle, spray, injector...). Per-experiment max speed. |
| mid Dec 2026 | Energy leaking through walls found and fixed. |

<br>
<br>

---

# Does it answer the question?


Honest scoreboard, as of now.

**Yes, and I have numbers:**

- A conservation law of fluids (continuity) holds to about 1% through a nozzle, with no continuity code in the engine.
- Speed rises as the channel narrows and density drops, which is the Bernoulli trade.
- Momentum exchange between fast and slow layers shows up (blowover, injector, spray).
- A jet drags a liquid out of a cup. 80 particles out against 12 from thermal leak.
- Temperature and pressure of an ideal gas can be measured from the particles and obey the ideal-gas law at low density.
- Solids appear too: hexagonal lattices, defects, domain walls.

**Seen but not proven:**

- The wake structure behind the wing, the shockwave in the projectile, the curl in the packed circle. I saw them, I have not measured them.

**Not yet:**

- Viscosity as a number. Vorticity. Anything resembling Navier–Stokes extracted from the data. This is where the answer to "is it a fluid" becomes "yes, and it obeys these equations", and I'm not there.
I expect these behaviours to arise once I add attractive and repulsive forces between the particles.

<br>
<br>

---

# Known bugs and limitations


**Pressure is wrong in dense gas.** The `P` in a region is only the ideal-gas part, $P = nkT$. It counts the motion and misses the discs pushing on each other, which dominates once the gas is dense. At $\varphi \approx 0.9$ it's off by a factor of tens. For hard discs in 2D a reasonable correction is

$$Z = \frac{P}{nkT} \approx \frac{1+\varphi^2/8}{(1-\varphi)^2}$$

which is about 40 at $\varphi = 0.89$. That correction is not in yet. I already have the exact instrument for it: walls store the momentum handed to them, so pressure on a wall is that impulse per time per length. The plan is to derive the non-ideal pressure properly, and compare it with the wall count.

**Particles can tunnel through each other** if one is very fast (above about 60 px/frame) in a slow mixture, given particles are slow enough. Particle–wall tunnelling is completely eradicated. Particle–particle is a deliberate leave-alone: those steps skip past most of a screen in a second, and the same sweep that guards walls could be reused if I ever need it.

**Region values use centres only.** A disc half inside a region counts or doesn't. It's noisy for small regions, and φ near region edges is biased.

**The reflect walls are built at load.** Resizing the window does not move them until you restart the experiment.

**Heavy ones are heavy.** Projectile HD (about 12,000 discs) and Wind Tunnel HD (10,000+ in flight) are slow. 180 ms a frame headless for the projectile.

**It's a 2D ideal hard-disc gas.** The adiabatic index is 2, not 1.4. Anything quantitative has to be read with that in mind. Highest accuracy when sizes of shapes drawn are considered relative to atomic radii as particle radii. 

<br>
<br>

---

# What's next


**Cohesivity.** In May 2026 a flipped sign made particles stick together, and I saw what an attractive force does to the picture: it holds them together like a liquid. I want to do it properly. Every particle gets an intrinsic property, a charge, and the force between two particles depends on both charges. Same sign repels, opposite sign attracts. That's the knob that should let a gas condense into a liquid, give a surface tension, and make droplets. It also breaks the ideal-gas pressure completely, so the non-ideal pressure derivation has to come first. Or at the same time.

**Curl, divergence, Laplacian.** The regions measure scalars. A fluid needs fields. The plan is a small circular region that appears when you ctrl+click:

- **Divergence** is the net flux out through the circle's edge divided by its area: $\nabla\cdot\mathbf v \approx \frac{1}{A}\oint \mathbf v\cdot\hat n\,dl$. Count particles crossing the edge outward minus inward.
- **Curl** is the circulation around the edge divided by the area: $(\nabla\times\mathbf v)_z \approx \frac{1}{A}\oint \mathbf v\cdot d\mathbf l$. Average the tangential velocity of particles in a ring. This is the number that would tell me if the packed circle really has a vortex, and the projectile's "curl at the edges".
- **Laplacian** from the difference between the average at the edge and the centre.

Then, if those numbers are good, work backwards: from the measured fields, try to recover the Navier–Stokes terms. That would be the answer to the question.

**An order parameter** for the crystals. $\varphi$ alone can't separate a perfect crystal from a jammed mess. The standard one for hexagonal order is $\psi_6 = \frac{1}{N}\left|\sum_j \frac{1}{6}\sum_k e^{6i\theta_{jk}}\right|$ over each particle's neighbours.

**Measuring Swarm Walk** (mean squared displacement against time), and a region on the Wall Crash.
