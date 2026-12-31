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

/** Types in bursts with short pauses. Each hand strikes one finger at a time. */
function createTyping(arms: Object3D[], fingers: Object3D[][]) {
	const hands = arms.map((arm, side) => ({
		arm,
		fingers: fingers[side].map((object) => ({ object, strike: 1 })),
		nextKey: random(0, 0.2),
		reach: 0,
		reachTarget: 0,
		lift: 0,
	}));
	let typing = true;
	let until = 4;

	return (time: number, dt: number) => {
		if (time > until) {
			typing = !typing;
			until = time + (typing ? random(2.5, 6) : random(0.5, 1.6));
		}
		for (const hand of hands) {
			if (typing && time > hand.nextKey) {
				const finger =
					hand.fingers[Math.floor(Math.random() * hand.fingers.length)];
				finger.strike = 0;
				hand.nextKey = time + random(0.09, 0.26);
				if (Math.random() < 0.35) hand.reachTarget = random(-0.07, 0.07);
			}
			hand.reach = ease(hand.reach, hand.reachTarget, 9, dt);
			let pressed = 0;
			for (const finger of hand.fingers) {
				// 0 -> 1 over one key press: lift, strike, return.
				finger.strike = Math.min(1, finger.strike + dt / 0.17);
				const wave = Math.sin(finger.strike * Math.PI * 2);
				finger.object.rotation.x = wave > 0 ? wave * 0.5 : wave * 0.14;
				pressed = Math.max(pressed, -wave);
			}
			hand.lift = ease(hand.lift, typing ? 0.012 - pressed * 0.012 : 0, 25, dt);
			hand.arm.rotation.set(hand.lift, hand.reach, 0);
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
	const type = createTyping(
		[part("arm_l"), part("arm_r")],
		["l", "r"].map((side) =>
			[0, 1, 2, 3].map((i) => part(`finger_${side}${i}`)),
		),
	);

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
