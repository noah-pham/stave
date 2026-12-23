import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  OrthographicCamera,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three"
import type { Matrix4 } from "three"
import rig from "@openpiano/motion/data/rig.json"
import { skinVertex } from "@openpiano/stage/materials"

const BONES = 17
const PIXEL_RATIO = 2

const fragmentShader = /* glsl */ `
varying vec3 P,N,S;
varying vec4 bio;
uniform vec4 uTips[5];
uniform vec3 uGlow;
uniform vec3 uDeep;
uniform vec3 uSkin;
uniform vec3 uLight;
uniform vec3 uNail;
void main(){
  vec3 n=normalize(N);
  if(n.y<0.)n=-n;
  float lit=smoothstep(-.15,.95,dot(n,normalize(vec3(-.5,.78,-.38))));
  vec3 skin=mix(uDeep,uSkin,smoothstep(0.,.55,lit));
  skin=mix(skin,uLight,smoothstep(.5,1.,lit)*.75);
  skin=mix(skin,uDeep,bio.z*.16);
  float nail=smoothstep(.35,.6,bio.x);
  float cuticle=nail*(1.-smoothstep(.6,.9,bio.x));
  float glow=0.;
  for(int i=0;i<5;i++)glow=max(glow,uTips[i].w*(1.-smoothstep(15.,34.,distance(S,uTips[i].xyz))));
  vec3 tint=uGlow*(.72+.42*lit);
  vec3 c=mix(skin,tint,glow*.92);
  c=mix(c,mix(uNail,vec3(1.),glow*.25),nail*.62);
  c=mix(c,uDeep,cuticle*.35);
  c=mix(c,mix(uDeep*.72,uGlow*.6,glow),1.-smoothstep(.0,.3,n.y));
  float a=mix(1.,.5,smoothstep(-110.,-10.,S.z));
  gl_FragColor=vec4(c*a,a);
}
`

async function loadGeometry() {
  const res = await fetch(import.meta.env.BASE_URL + "stage/hand-flat.dat?v=1")
  if (!res.ok || !res.body) throw new Error("Could not load the hand.")
  const data = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
  const [count, size] = new Uint32Array(data, 0, 2)
  const position = Float32Array.from(new Int16Array(data, 8, count * 3), (v) => v / 128)
  const detail = new Uint8Array(data, 8 + count * 18, count * 2)
  const skin = new Uint8Array(count * 4)
  for (let i = 0; i < count; i++) {
    skin[i * 4] = detail[i * 2]
    skin[i * 4 + 2] = detail[i * 2 + 1]
  }
  const packed = new Int8Array(data, 8 + count * 6, count * 4)
  const normal = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) normal[i * 3 + k] = packed[i * 4 + k] / 127
  const mesh = new BufferGeometry()
  mesh.setAttribute("position", new BufferAttribute(position, 3))
  mesh.setAttribute("normal", new BufferAttribute(normal, 3))
  mesh.setAttribute("aJoint", new BufferAttribute(new Uint8Array(data, 8 + count * 10, count * 4), 4))
  mesh.setAttribute("aWeight", new BufferAttribute(new Uint8Array(data, 8 + count * 14, count * 4), 4, true))
  mesh.setAttribute("aSkin", new BufferAttribute(skin, 4, true))
  mesh.setIndex(new BufferAttribute(new Uint16Array(data, 8 + count * 20, size), 1))
  return mesh
}

export type Frame = { x: number; z: number; width: number; height: number; scale: number }

async function createModel() {
  const geometry = await loadGeometry()
  const canvas = document.createElement("canvas")
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const bones = new Float32Array(BONES * 8)
  const uniforms = {
    uBones: { value: bones },
    uTips: { value: rig.map((joints) => new Vector4(...joints[3], 0)) },
    uGlow: { value: new Color() },
    uDeep: { value: new Vector3(0.62, 0.36, 0.26) },
    uSkin: { value: new Vector3(0.89, 0.67, 0.54) },
    uLight: { value: new Vector3(0.98, 0.84, 0.74) },
    uNail: { value: new Vector3(1, 0.9, 0.85) },
  }
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({ vertexShader: skinVertex, fragmentShader, uniforms, side: DoubleSide }),
  )
  mesh.frustumCulled = false
  const scene = new Scene()
  scene.add(mesh)
  const camera = new OrthographicCamera()
  camera.up.set(0, 0, -1)
  camera.position.set(0, 600, 0)
  camera.lookAt(0, 0, 0)
  camera.near = 1
  camera.far = 1200
  const turn = new Quaternion()
  const move = new Quaternion()

  return (
    target: CanvasRenderingContext2D,
    skeleton: Matrix4[],
    side: number,
    glow: number[],
    colour: string,
    frame: Frame,
  ) => {
    for (const [i, bone] of skeleton.entries()) {
      const e = bone.elements
      turn.setFromRotationMatrix(bone).toArray(bones, i * 8)
      move
        .set(e[12] / 2, e[13] / 2, e[14] / 2, 0)
        .multiply(turn)
        .toArray(bones, i * 8 + 4)
    }
    glow.forEach((amount, i) => (uniforms.uTips.value[i].w = amount))
    uniforms.uGlow.value.setStyle(colour, "")
    mesh.scale.x = side
    const { width, height, scale } = frame
    camera.left = frame.x
    camera.right = frame.x + width / scale
    camera.top = -frame.z
    camera.bottom = -(frame.z + height / scale)
    camera.updateProjectionMatrix()
    const ratio = Math.min(PIXEL_RATIO, window.devicePixelRatio || 1)
    const w = Math.round(width * ratio)
    const h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    renderer.render(scene, camera)
    if (target.canvas.width !== w || target.canvas.height !== h) {
      target.canvas.width = w
      target.canvas.height = h
    }
    target.clearRect(0, 0, w, h)
    target.shadowColor = "rgb(20 12 8 / 0.42)"
    target.shadowBlur = 9 * ratio
    target.shadowOffsetX = 3 * ratio
    target.shadowOffsetY = 3 * ratio
    target.drawImage(canvas, 0, 0)
  }
}

let model: ReturnType<typeof createModel> | undefined

export const handModel = () =>
  (model ??= createModel().catch((error) => {
    model = undefined
    throw error
  }))
