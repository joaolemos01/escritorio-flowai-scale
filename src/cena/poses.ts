import { Bone, Quaternion, Vector3, type Object3D } from 'three'
import type { Pose } from '../vida/tipos'

// Os esqueletos têm todos os ossos sem giro na posição de descanso (braços abertos, de frente para +z).
// Cada pose diz onde ficam mãos e pés; o resto do braço e da perna sai por cálculo, em qualquer altura de pessoa.

const ASSENTO = 0.44
const LADOS = [['Left', 1], ['Right', -1]] as const
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z)
const giro = (e: Vector3, a: number) => new Quaternion().setFromAxisAngle(e, a)

export type Corpo = { ossos: Map<string, Bone>; ordem: Bone[]; descanso: Map<string, Vector3>; folga: number; queixo: Vector3 }
export type Quadro = { quadril: Vector3; giros: Map<string, Quaternion> }
export type Mesa = { tampo: number; alcance: number }

/** forte = corpo largo: os braços caem mais abertos e o queixo fica mais à frente. */
export function lerCorpo(raiz: Object3D, forte = false): Corpo {
  const ossos = new Map<string, Bone>(), descanso = new Map<string, Vector3>(), ordem: Bone[] = []
  raiz.traverse((o) => {
    if (!(o as Bone).isBone) return
    const osso = o as Bone
    const pai = descanso.get(osso.parent?.name ?? '')
    ossos.set(osso.name, osso); ordem.push(osso)
    descanso.set(osso.name, osso.position.clone().add(pai ?? v3(0, 0, 0)))
  })
  return { ossos, ordem, descanso, folga: forte ? 0.4 : 0.07, queixo: forte ? v3(-0.05, -0.1, 0.2) : v3(-0.045, -0.085, 0.13) }
}

/** Calcula a pose no instante t (segundos). andado = metros percorridos, para o passo acompanhar o chão. */
export function posar(corpo: Corpo, status: Pose, t: number, mesa: Mesa, andado = 0): Quadro {
  const { descanso, ossos, ordem } = corpo
  const R = (n: string) => descanso.get(n)!
  const mundo = new Map<string, Quaternion>(), lugar = new Map<string, Vector3>()
  const sentado = status === 'typing' || status === 'thinking' || status === 'shell' || status === 'sentado'
  const solto = status === 'shell' || status === 'sentado'
  const perna = R('LeftUpLeg').y - R('LeftFoot').y, amplo = perna * 0.36, passada = (andado / (amplo * 4)) * 2 * Math.PI

  const quadril = R('Hips').clone()
  if (sentado) quadril.set(0, ASSENTO + 0.1 + R('Hips').y - R('LeftUpLeg').y, solto ? 0.03 : 0.05)
  else quadril.y -= status === 'andando' ? 0.03 + Math.cos(passada * 2) * 0.012 : 0.012

  const pai = (n: string) => ossos.get(n)!.parent!.name
  const achar = (n: string): Vector3 => {
    const ja = lugar.get(n)
    if (ja) return ja
    if (n === 'Hips') return quadril
    const p = pai(n), r = R(n).clone().sub(R(p)).applyQuaternion(mundo.get(p) ?? new Quaternion()).add(achar(p))
    lugar.set(n, r)
    return r
  }
  const apontar = (n: string, filho: string, dir: Vector3) =>
    mundo.set(n, new Quaternion().setFromUnitVectors(R(filho).clone().sub(R(n)).normalize(), dir.clone().normalize()))
  /** Membro de duas partes: a ponta chega no alvo e a dobra vai para o lado do polo. */
  const alcancar = (a: string, b: string, c: string, alvo: Vector3, polo: Vector3) => {
    const la = R(b).distanceTo(R(a)), lb = R(c).distanceTo(R(b)), de = achar(a)
    const reta = alvo.clone().sub(de), d = Math.min(Math.max(reta.length(), Math.abs(la - lb) + 0.01), (la + lb) * 0.995)
    reta.normalize()
    const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x))
    const fora = polo.clone().addScaledVector(reta, -polo.dot(reta)).normalize()
    const dobra = de.clone().addScaledVector(reta, x).addScaledVector(fora, h)
    const ponta = de.clone().addScaledVector(reta, d)
    apontar(a, b, dobra.clone().sub(de)); apontar(b, c, ponta.clone().sub(dobra))
    lugar.set(b, dobra); lugar.set(c, ponta)
  }

  // tronco e cabeça
  const respira = Math.sin(t * 1.7) * 0.008
  const inclina = { typing: 0.2, thinking: 0.24, shell: -0.1, waiting: 0, idle: 0.01, andando: 0.05, olhando: 0.05, ajudando: 0.2, jogando: 0.12, sentado: -0.12 }[status] + respira
  mundo.set('Hips', giro(X, sentado ? inclina * 0.3 : 0))
  ;['Spine', 'Spine1', 'Spine2'].forEach((n, i) => mundo.set(n, giro(X, inclina * (0.5 + i * 0.25))))
  const [cx, cy, cz] = {
    typing: [0.1 + Math.sin(t * 0.9) * 0.03, Math.sin(t * 0.6) * 0.07, 0],
    thinking: [0.06 + Math.sin(t * 0.7) * 0.03, 0.12 + Math.sin(t * 0.45) * 0.08, -0.09],
    shell: [0.08, Math.sin(t * 0.5) * 0.1, 0],
    waiting: [-0.04, 0, Math.sin(t * 5) * 0.03],
    idle: [0.03, 0.1 + Math.sin(t * 0.5) * 0.25, 0],
    andando: [0.02, Math.sin(t * 0.8) * 0.12, 0],
    olhando: [0.2 + Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.55) * 0.2, -0.05],
    ajudando: [0.12 + Math.sin(t * 2.2) * 0.06, 0.1 + Math.sin(t * 0.7) * 0.3, 0],
    jogando: [0.22, Math.sin(t * 1.4) * 0.1, Math.sin(t * 2.3) * 0.05],
    sentado: [0.02, Math.sin(t * 0.4) * 0.35, 0],
  }[status] as [number, number, number]
  mundo.set('Neck', giro(X, inclina * 0.4 + cx * 0.5))
  mundo.set('Head', giro(Y, cy).multiply(giro(X, cx)).multiply(giro(Z, cz)))
  const cabeca = achar('Head')

  for (const [l, s] of LADOS) {
    // pernas
    const fase = passada + (s > 0 ? 0 : Math.PI), sobe = status === 'andando' ? Math.max(0, -Math.sin(fase)) : 0
    const pe = status === 'andando' ? v3(s * 0.095, R(l + 'Foot').y + sobe * 0.1, R(l + 'Foot').z + Math.cos(fase) * amplo)
      : sentado ? v3(s * 0.13, R(l + 'Foot').y, solto ? 0.5 : 0.36 + (s < 0 ? 0.05 : 0)) : R(l + 'Foot').clone().setX(s * 0.115)
    alcancar(l + 'UpLeg', l + 'Leg', l + 'Foot', pe, v3(s * 0.12, sentado ? 1 : 0, 1))
    const pisa = giro(Y, s * (status === 'andando' ? 0.05 : 0.14)).multiply(giro(X, sobe * 0.45))
    mundo.set(l + 'Foot', pisa); mundo.set(l + 'ToeBase', pisa)

    // braços
    mundo.set(l + 'Shoulder', mundo.get('Spine2')!.clone())
    const ombro = achar(l + 'Arm').clone()
    let mao: Vector3, polo = v3(s * 0.55, -1, -0.25), palma: Vector3 | null = null
    if (status === 'typing') {
      // cada mão no seu tempo, com pausas curtas
      const bate = Math.max(0, Math.sin(t * 13 + (s > 0 ? 0 : 1.9))) * (Math.sin(t * 1.3 + s) > -0.6 ? 1 : 0)
      mao = v3(0.04 + s * 0.1 + Math.sin(t * 2.1 + s) * 0.012, mesa.tampo + 0.07 + bate * 0.018, mesa.alcance - 0.13)
      palma = v3(-s * 0.12, -0.12 - bate * 0.12, 1)
    } else if ((status === 'thinking' || status === 'olhando') && s < 0) {
      mao = cabeca.clone().add(corpo.queixo); polo = v3(-0.35, -1, 0.35); palma = v3(0.25, 1, -0.1)
    } else if (status === 'thinking') {
      mao = v3(-0.02, mesa.tampo + 0.055, mesa.alcance - 0.12); polo = v3(1, -0.6, 0); palma = v3(-1, -0.05, 0.25)
    } else if (status === 'olhando') {
      // o braço esquerdo cruza na frente e apoia o outro
      mao = v3(-0.1, ombro.y - 0.27, corpo.folga > 0.2 ? 0.3 : 0.19); polo = v3(1, -0.7, 0); palma = v3(-1, 0.1, 0.1)
    } else if (status === 'ajudando' && s < 0) {
      // aponta para a tela
      mao = ombro.clone().add(v3(0.12 + Math.sin(t * 1.9) * 0.05, -0.1 + Math.sin(t * 2.7) * 0.03, 0.6)); polo = v3(-0.6, -1, 0); palma = v3(0.1, 0, 1)
    } else if (status === 'jogando') {
      mao = v3(s * 0.15 + (s > 0 ? Math.sin(t * 5) * 0.03 : 0), 1.02 + (s < 0 ? Math.max(0, Math.sin(t * 15)) * 0.02 : 0), 0.46); palma = v3(-s * 0.15, -0.25, 1)
    } else if (status === 'andando') {
      mao = ombro.clone().add(v3(s * corpo.folga, -1, -Math.cos(passada + (s > 0 ? 0 : Math.PI)) * 0.42)); polo = v3(s * 0.3, 0, -1); palma = v3(0, -1, 0.15)
    } else if (solto) {
      mao = v3(s * 0.1, ASSENTO + 0.2, 0.3); palma = v3(-s * 0.35, -0.2, 1)
    } else if (status === 'waiting' && s < 0) {
      const aceno = Math.sin(t * 7)
      mao = ombro.clone().add(v3(-0.2 + aceno * 0.1, 0.4, 0.1)); polo = v3(-1, -0.5, 0); palma = v3(aceno * 0.35, 1, 0.05)
    } else {
      mao = ombro.clone().add(v3(s * corpo.folga, -1, 0.06)); polo = v3(s * 0.3, 0, -1); palma = v3(0, -1, 0.12)
    }
    alcancar(l + 'Arm', l + 'ForeArm', l + 'Hand', mao, polo)
    const lado = v3(s, 0, 0)
    const gm = palma ? new Quaternion().setFromUnitVectors(lado, palma.normalize()) : mundo.get(l + 'ForeArm')!.clone()
    if (status === 'waiting' && s < 0) gm.premultiply(giro(Y, Math.PI / 2))
    mundo.set(l + 'Hand', gm)
  }

  const giros = new Map<string, Quaternion>()
  for (const o of ordem) {
    const m = mundo.get(o.name) ?? new Quaternion(), p = mundo.get(o.parent?.name ?? '')
    giros.set(o.name, p ? p.clone().invert().multiply(m) : m.clone())
  }
  return { quadril, giros }
}

/** Leva o corpo para o quadro; k = 1 chega na hora. Devolve quanto ainda falta. */
export function aproximar(corpo: Corpo, q: Quadro, k: number) {
  let falta = 0
  for (const o of corpo.ordem) {
    const g = q.giros.get(o.name)!
    if (k >= 1) o.quaternion.copy(g); else o.quaternion.slerp(g, k)
    falta = Math.max(falta, o.quaternion.angleTo(g))
  }
  corpo.ossos.get('Hips')!.position.lerp(q.quadril, k)
  return falta
}
