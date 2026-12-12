import type { Messages } from '../en'
import { plural } from '../plural'

export const files: Messages['files'] = {
  groups: {
    trip: 'Toda a viagem',
    cities: 'Cidades',
    stays: 'Estadias',
    transports: 'Trajetos',
    activities: 'Atividades',
    places: 'Locais',
    expenses: 'Despesas',
  },
  onlyOnThisPhoneState: '🔒 Só neste telemóvel',
  waitingToGoUp: '⏳ À espera de seguir para o servidor',
  serverDidntTakeIt: '⚠️ O servidor não o aceitou',
  sharedWithTrip: '🌐 Partilhado com a viagem',
  onServer: '🌐 No servidor',
  notOnServerYet: (name) =>
    name ? `⏳ Ainda não está no servidor: o telemóvel de ${name} ainda não o enviou` : '⏳ Ainda não está no servidor: o telemóvel ainda não o enviou',
  notOnThisPhone: '📱 Não está neste telemóvel',
  oldServer: '⚠️ O servidor de sincronização é demasiado antigo para fotos e documentos: precisa de ser atualizado',
  nSelected: {
    photo: (n) => `${n} ${n === 1 ? 'selecionada' : 'selecionadas'}`,
    document: (n) => `${n} ${n === 1 ? 'selecionado' : 'selecionados'}`,
  },
  selectAll: 'Selecionar tudo',
  deleteSome: {
    photo: (n) => `Eliminar ${plural(n, 'foto', 'fotos')}?`,
    document: (n) => `Eliminar ${plural(n, 'documento', 'documentos')}?`,
  },
  wholeBookingGoes: {
    photo: 'As de uma reserva completa saem de todos os trajetos dessa reserva.',
    document: 'Os de uma reserva completa saem de todos os trajetos dessa reserva.',
  },
  deletedForEveryone: {
    photo: 'Serão eliminadas para todos na viagem.',
    document: 'Serão eliminados para todos na viagem.',
  },
  belongsTo: 'Pertence a',
  wholeTrip: 'Toda a viagem',
  shareBooking: {
    flight: 'Voos com ligação? Dá a todos a mesma referência da reserva e um documento pode aparecer em cada um.',
    journey: 'Comprados com outros trajetos? Dá a todos a mesma referência da reserva e um documento pode aparecer em cada um.',
  },
  forEvery: {
    flight: (ref) => `Para todos os voos da reserva ${ref}`,
    journey: (ref) => `Para todos os trajetos da reserva ${ref}`,
  },
  alsoShowsOn: (titles) => `Também aparece em ${titles}.`,
  addPhotos: '📷 Adicionar fotos',
  addDocuments: '📄 Adicionar documentos',
  adding: 'A adicionar…',
  addingOf: (i, n) => `A adicionar ${i} de ${n}…`,
  tooLarge: (name, limit) =>
    `${name} é maior do que o servidor de sincronização aceita (${limit}). Guarda-o só neste telemóvel ou reduz o tamanho.`,
  couldntBeAdded: (name) => `Não foi possível adicionar ${name}.`,
  added: {
    photo: (n) => `${n === 1 ? 'Adicionada' : 'Adicionadas'} ${plural(n, 'foto', 'fotos')}.`,
    document: (n) => `${n === 1 ? 'Adicionado' : 'Adicionados'} ${plural(n, 'documento', 'documentos')}.`,
  },
  addSome: {
    photo: (n) => `Adicionar ${plural(n, 'foto', 'fotos')}`,
    document: (n) => `Adicionar ${plural(n, 'documento', 'documentos')}`,
  },
  checkingPhotos: 'A ver quais já estão na viagem…',
  alreadyIn: (n) =>
    n === 1
      ? '1 já está na viagem: não vai ser adicionada. Toca nela para a adicionares na mesma.'
      : `${n} já estão na viagem: não vão ser adicionadas. Toca numa para a adicionares na mesma.`,
  wereAlreadyIn: (n) => (n === 1 ? '1 já estava na viagem.' : `${n} já estavam na viagem.`),
  caption: 'Legenda',
  optional: 'Opcional',
  onlyOnThisPhone: 'Só neste telemóvel',
  notSentToServer: 'Não é enviado para o servidor, por isso os outros não o veem: para um passaporte, por exemplo.',
  staysHere: 'Fica aqui mesmo que a viagem passe para o servidor de sincronização mais tarde: para um passaporte, por exemplo.',
  photosAndDocuments: 'Fotos e documentos',
  title: 'Ficheiros',
  staysOnPhone: 'Ficam neste telemóvel: os links não os conseguem levar. Para os partilhar com o grupo, põe a viagem num servidor de sincronização (separador Viagem).',
  oldServerNotice: 'O servidor de sincronização é demasiado antigo para guardar fotos e documentos. Atualiza-o para os partilhar: até lá, ficam neste telemóvel.',
  waitingFiles: (n) => `⏳ ${plural(n, 'ficheiro à espera', 'ficheiros à espera')} de seguir para o servidor.`,
  refusedFiles: (n) => `⚠️ O servidor não aceitou ${plural(n, 'ficheiro', 'ficheiros')}: abre${n === 1 ? '-o' : '-os'} para ver porquê.`,
  viewLabel: 'Ver',
  documentsTab: 'Documentos',
  emptyDocuments: 'Bilhetes, cartões de embarque, reservas, seguros… Abrem aqui sem rede.',
  emptyPhotos: 'Fotos da viagem, por dia. Adiciona-as aqui, ou a uma estadia, uma atividade ou um local.',
  seeAll: (n) => `Ver todas as ${n} ›`,
  deletedNotice: {
    photo: (n) => `${plural(n, 'foto', 'fotos')} ${n === 1 ? 'eliminada' : 'eliminadas'}.`,
    document: (n) => `${plural(n, 'documento', 'documentos')} ${n === 1 ? 'eliminado' : 'eliminados'}.`,
  },
  takeSpace: (size) => `Ocupam ${size} neste telemóvel.`,
  noPhotosHere: 'Já não há fotos aqui.',
  backToPhotos: 'Voltar às fotos',
  photoCount: (n) => plural(n, 'foto', 'fotos'),
  gettingFromServer: 'A obter do servidor…',
  previous: '‹ Anterior',
  next: 'Seguinte ›',
  nOfM: (i, n) => `${i} de ${n}`,
  open: 'Abrir',
  shareOrSave: '📤 Partilhar ou guardar',
  download: '⬇️ Descarregar',
  forLabel: 'Para',
  everyOnBooking: {
    flight: (ref) => `Todos os voos da reserva ${ref}:`,
    journey: (ref) => `Todos os trajetos da reserva ${ref}:`,
  },
  taken: 'Tirada',
  addedLabel: {
    photo: 'Adicionada',
    document: 'Adicionado',
  },
  size: 'Tamanho',
  tryAgain: 'Tentar de novo',
  shareWithTrip: '🌐 Partilhar com a viagem',
  keepOnlyHere: '🔒 Manter só neste telemóvel',
  deleteThis: {
    photo: 'Eliminar esta foto?',
    document: 'Eliminar este documento?',
  },
  goesFromEvery: {
    flight: (ref) => `Sai de todos os voos da reserva ${ref}.`,
    journey: (ref) => `Sai de todos os trajetos da reserva ${ref}.`,
  },
  deletedForEveryoneOne: {
    photo: 'Será eliminada para todos na viagem.',
    document: 'Será eliminado para todos na viagem.',
  },
  keepThis: {
    photo: 'Manter esta foto só neste telemóvel?',
    document: 'Manter este documento só neste telemóvel?',
  },
  deletedFromOthers: {
    photo: 'É eliminada do servidor e dos telemóveis dos outros.',
    document: 'É eliminado do servidor e dos telemóveis dos outros.',
  },
  needsName: 'Precisa de um nome.',
  editTitle: {
    photo: 'Editar foto',
    document: 'Editar documento',
  },
  photoFileName: 'Foto.jpg',
  documentFileName: 'Documento',
  saveToPhone: '📥 Guardar no telemóvel',
  saveSelected: '📥 Guardar',
  saveTitle: (n) => `Guardar ${plural(n, 'foto', 'fotos')} neste telemóvel`,
  leaveOutMine: (n) => (n === 1 ? 'Deixar de fora a que eu adicionei' : `Deixar de fora as ${n} que eu adicionei`),
  inYourGallery: 'Já estão na tua galeria.',
  allYours: 'São todas tuas: desmarca para as guardares.',
  fromServerFirst: (n, size) =>
    n === 1
      ? `1 só está no servidor: é descarregada primeiro (${size}) e fica neste telemóvel.`
      : `${n} só estão no servidor: são descarregadas primeiro (${size}) e ficam neste telemóvel.`,
  saveContinue: 'Continuar',
  gettingReady: (from, to) => (from === to ? `A preparar a foto ${from}…` : `A preparar as fotos ${from}–${to}…`),
  saveBatch: (n) => `📥 Guardar ${plural(n, 'foto', 'fotos')}`,
  part: (i, n) => `Parte ${i} de ${n}`,
  shareHint: 'Na folha de partilha, escolhe Guardar imagens (iPhone) ou a app da galeria.',
  savedPhotos: (n) => `${n === 1 ? 'Guardada' : 'Guardadas'} ${plural(n, 'foto', 'fotos')}.`,
  couldntSave: (n) =>
    n === 1
      ? 'Não foi possível guardar 1 foto: não está neste telemóvel e o servidor não a conseguiu enviar.'
      : `Não foi possível guardar ${n} fotos: não estão neste telemóvel e o servidor não as conseguiu enviar.`,
  shareFailed: 'Não foi possível abrir a folha de partilha. Tenta de novo.',
}
