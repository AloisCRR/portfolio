import {
	Group,
	LinearFilter,
	LinearMipmapLinearFilter,
	Mesh,
	MeshBasicMaterial,
	type Object3D,
	OrthographicCamera,
	Scene,
	SRGBColorSpace,
	TextureLoader,
	Vector3,
	WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/*
 * Plays the baked hero scene. Light and shadow are already in the texture, so
 * there are no lights here: every frame only moves a few parts.
 *
 * The camera matches HERO_VIEW in hero-scene/scene.py, so the canvas lines up
 * with the still image. Blender is Z-up and glTF is Y-up: (x, y, z) -> (x, z, -y).
 */
const TARGET = new Vector3(1.55, 1.03, -1.35);
const VIEW_SIZE = 4.5;
const ELEVATION = (28 * Math.PI) / 180;

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Moves `from` towards `to` at the same speed on any frame rate. */
const ease = (from: number, to: number, speed: number, dt: number) =>
	from + (to - from) * (1 - Math.exp(-speed * dt));

// Head angles in radians, relative to the pose in the model. Negative pitch looks down.
const LOOKS = {
	left: { yaw: 0.2, pitch: 0 },
	middle: { yaw: -0.38, pitch: 0 },
	right: { yaw: -0.95, pitch: 0 },
	keyboard: { yaw: -0.3, pitch: -0.2 },
};
type Look = keyof typeof LOOKS;

/** Glances between the screens, mostly at the one in the middle. */
function createHead(head: Object3D) {
	let look: Look = "middle";
	let until = 1.5;
	let yaw = 0;
	let pitch = 0;

	return (time: number, dt: number) => {
		if (time > until) {
			const next: Look[] =
				look === "middle"
					? ["left", "right", "right", "keyboard"]
					: ["middle", "middle", look === "right" ? "left" : "right"];
			look = next[Math.floor(Math.random() * next.length)];
			until =
				time + (look === "keyboard" ? random(0.7, 1.4) : random(1.8, 4.5));
		}
		yaw = ease(yaw, LOOKS[look].yaw, 5, dt);
		pitch = ease(pitch, LOOKS[look].pitch, 5, dt);
		head.rotation.set(
			pitch + Math.sin(time * 0.9) * 0.012,
			yaw + Math.sin(time * 0.6) * 0.02,
			0,
			"YXZ",
		);
	};
}

interface Arm {
	upper: Object3D;
	forearm: Object3D;
	fingers: Object3D[];
	/** How far the hand may travel from its home position, left (-) to right (+). */
	range: [number, number];
}

// Distances in scene units; one key is about 0.05 wide.
const HAND_FROM_ELBOW = 0.53;
const ROWS: [number, number] = [-0.03, 0.085];

/**
 * Types in bursts with short pauses. Each hand strikes one finger at a time and
 * wanders over its own half of the keyboard, sideways and between the rows.
 */
function createTyping(arms: Arm[]) {
	const hands = arms.map(({ upper, forearm, fingers, range }) => ({
		upper,
		forearm,
		range,
		fingers: fingers.map((object) => ({ object, strike: 1 })),
		elbow: forearm.position.clone(),
		// The upper arm hangs from the shoulder: down and slightly forward.
		drop: upper.position.y - forearm.position.y,
		ahead: upper.position.z - forearm.position.z,
		nextKey: random(0, 0.2),
		x: 0,
		row: 0,
		target: { x: 0, row: 0 },
		lift: 0,
	}));
	let typing = true;
	let until = 4;

	return (time: number, dt: number) => {
		if (time > until) {
			typing = !typing;
			until = time + (typing ? random(3, 7) : random(0.5, 1.4));
		}
		for (const hand of hands) {
			if (typing && time > hand.nextKey) {
				const finger =
					hand.fingers[Math.floor(Math.random() * hand.fingers.length)];
				finger.strike = 0;
				hand.nextKey = time + random(0.09, 0.24);
				if (Math.random() < 0.45) {
					hand.target = { x: random(...hand.range), row: random(...ROWS) };
					// Travel first, then press.
					hand.nextKey += Math.abs(hand.target.x - hand.x) * 0.9;
				}
			}
			hand.x = ease(hand.x, hand.target.x, 10, dt);
			hand.row = ease(hand.row, hand.target.row, 10, dt);

			let pressed = 0;
			for (const finger of hand.fingers) {
				// 0 -> 1 over one key press: lift, strike, return.
				finger.strike = Math.min(1, finger.strike + dt / 0.17);
				const wave = Math.sin(finger.strike * Math.PI * 2);
				finger.object.rotation.x = wave > 0 ? wave * 0.5 : wave * 0.14;
				pressed = Math.max(pressed, -wave);
			}

			// The hand rises a little while it travels and dips on a key press.
			const left = Math.hypot(
				hand.target.x - hand.x,
				hand.target.row - hand.row,
			);
			const lift = typing ? 0.012 - pressed * 0.012 + left * 0.25 : 0;
			hand.lift = ease(hand.lift, Math.min(lift, 0.05), 25, dt);

			// Reaching for a higher row swings the upper arm forward; the elbow follows.
			const swing = hand.row / hand.drop;
			const up = hand.drop * (1 - Math.cos(swing)) + hand.ahead * Math.sin(swing);
			hand.upper.rotation.x = swing;
			hand.forearm.position.set(
				hand.elbow.x,
				hand.elbow.y + up,
				hand.elbow.z - hand.drop * Math.sin(swing),
			);
			hand.forearm.rotation.set(
				hand.lift - up / HAND_FROM_ELBOW,
				-hand.x / HAND_FROM_ELBOW,
				0,
				"YXZ",
			);
		}
	};
}

export async function startHeroScene(
	container: HTMLElement,
	canvas: HTMLCanvasElement,
	modelUrl: string,
	textureUrl: string,
) {
	const [gltf, texture] = await Promise.all([
		new GLTFLoader().loadAsync(modelUrl),
		new TextureLoader().loadAsync(textureUrl),
	]);

	const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	texture.flipY = false;
	texture.colorSpace = SRGBColorSpace;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.magFilter = LinearFilter;
	texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

	const material = new MeshBasicMaterial({ map: texture });
	const model: Group = gltf.scene;
	model.traverse((object) => {
		if (object instanceof Mesh) object.material = material;
	});
	const part = (name: string) => {
		const object = model.getObjectByName(name);
		if (!object) throw new Error(`Hero scene has no part "${name}"`);
		return object;
	};

	const scene = new Scene();
	scene.add(model);

	const half = VIEW_SIZE / 2;
	const camera = new OrthographicCamera(-half, half, half, -half, 1, 30);
	const flat = Math.cos(ELEVATION) / Math.SQRT2;
	camera.position
		.set(-flat, Math.sin(ELEVATION), flat)
		.multiplyScalar(12)
		.add(TARGET);
	camera.lookAt(TARGET);

	const body = part("body");
	const bodyY = body.position.y;
	const fans = [0, 1, 2].map((i) => part(`fan_${i}`));
	const moveHead = createHead(part("head"));
	const arm = (side: string, range: [number, number]): Arm => ({
		upper: part(`upper_${side}`),
		forearm: part(`arm_${side}`),
		fingers: [0, 1, 2, 3].map((i) => part(`finger_${side}${i}`)),
		range,
	});
	const type = createTyping([
		arm("l", [-0.15, 0.08]),
		arm("r", [-0.08, 0.15]),
	]);

	let time = 0;
	let last = 0;
	const frame = (now: number) => {
		// Cap the step so nothing jumps after the tab was in the background.
		const dt = Math.min((now - last) / 1000, 0.05);
		last = now;
		time += dt;
		moveHead(time, dt);
		type(time, dt);
		body.position.y = bodyY + Math.sin(time * 1.7) * 0.005;
		for (const [i, fan] of fans.entries()) fan.rotation.z -= dt * (5 + i * 0.6);
		renderer.render(scene, camera);
	};

	new ResizeObserver(() => {
		const size = container.clientWidth;
		if (!size) return;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		renderer.setSize(size, size, false);
		renderer.render(scene, camera);
	}).observe(container);

	// Only spend battery while the scene is on screen.
	new IntersectionObserver(([entry]) => {
		renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
	}).observe(container);
}
