import type { Sala } from './tipos'

const NEUTRO = '#9aa8b5'

/** Projeto novo entra no fim da lista: assim nenhuma sala existente muda de lugar. */
export const SALAS: Sala[] = [
  {
    id: 'videos', nome: 'Fábrica de Vídeos', tipo: 'projeto', situacao: 'pronta', cor: '#f97316', qa: true,
    descricao: 'Transforma uma ideia em vídeo 3D pronto para postar.',
    postos: ['Roteiro', 'Cena 3D', 'Áudio', 'Montagem'],
    objetos: [
      { modelo: 'cabine', x: -2.4, z: -2.4 },
      { modelo: 'prateleira', x: -1.1, z: -2.6 },
      { modelo: 'tv', x: 0.55, z: -2.75, y: 1.15, escala: 1.5, parede: true },
      { modelo: 'planta', x: 0.55, z: -2.45 },
      { modelo: 'servidor', x: -2.6, z: -0.75, giro: 90 },
      { modelo: 'servidor', x: -2.6, z: -0.1, giro: 90 },
      { modelo: 'refletor', x: 2.3, z: -1.95 },
      { modelo: 'camera', x: 2.25, z: 0.1 },
      { modelo: 'cadeira-diretor', x: 2.3, z: 2.2, giro: 180 },
      { modelo: 'claquete', x: -2.2, z: 2.35, giro: 20, escala: 3.6 },
    ],
  },
  {
    id: 'carrossel', nome: 'Fábrica de Carrossel', tipo: 'projeto', situacao: 'sem-moveis', cor: '#ec4899', qa: true,
    descricao: 'Transforma um assunto em carrossel para Instagram e TikTok.',
    postos: ['Pauta', 'Texto', 'Design', 'Capa'], objetos: [],
  },
  {
    id: 'sites', nome: 'Máquina de Sites', tipo: 'projeto', situacao: 'sem-moveis', cor: '#4158f0', qa: true,
    descricao: 'Encontra empresas sem site, cria a prévia e publica.',
    postos: ['Busca', 'Prévia', 'Publicação', 'Manutenção'], objetos: [],
  },
  {
    id: 'whatsapp', nome: 'Atendimento WhatsApp', tipo: 'projeto', situacao: 'sem-moveis', cor: '#22c55e',
    descricao: 'Responde, tira dúvidas e fecha com quem chama.',
    postos: ['Primeiro contato', 'Dúvidas', 'Fechamento', 'Pós-venda'], objetos: [],
  },
  {
    id: 'editor-videos', nome: 'Editor de Vídeos', tipo: 'projeto', situacao: 'em-obras', cor: '#facc15', qa: true,
    descricao: 'Corta, legenda e exporta vídeos.',
    postos: ['Corte', 'Legendas', 'Som', 'Exportação'], objetos: [],
  },
  {
    id: 'recepcao', nome: 'Recepção', tipo: 'comum', situacao: 'sem-moveis', cor: NEUTRO,
    descricao: 'Por onde os agentes chegam.', postos: [], objetos: [],
  },
  {
    id: 'qa', nome: 'QA', tipo: 'comum', situacao: 'sem-moveis', cor: '#ef4444',
    descricao: 'Confere tudo que é visual. Aprova ou devolve para ajuste.',
    postos: ['Gerente', 'Sites', 'Vídeos', 'Carrossel'], objetos: [],
  },
  {
    id: 'equipe', nome: 'Equipe compartilhada', tipo: 'comum', situacao: 'sem-moveis', cor: '#8b5cf6',
    descricao: 'Mesa de quem trabalha em mais de um projeto.',
    postos: ['Postagem', 'Pesquisa'], objetos: [],
  },
  {
    id: 'reuniao', nome: 'Reunião', tipo: 'comum', situacao: 'sem-moveis', cor: NEUTRO,
    descricao: 'Onde a equipe combina o trabalho.', postos: [], objetos: [],
  },
  {
    id: 'copa', nome: 'Copa', tipo: 'comum', situacao: 'sem-moveis', cor: NEUTRO,
    descricao: 'Pausa para o café.', postos: [], objetos: [],
  },
  {
    id: 'lounge', nome: 'Lounge', tipo: 'comum', situacao: 'sem-moveis', cor: NEUTRO,
    descricao: 'Descanso entre uma tarefa e outra.', postos: [], objetos: [],
  },
  {
    id: 'jogos', nome: 'Jogos', tipo: 'comum', situacao: 'sem-moveis', cor: NEUTRO,
    descricao: 'Sinuca, fliperama e videogame.', postos: [], objetos: [],
  },
]
