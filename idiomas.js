// =====================================================
// IDIOMAS: español, inglés y portugués de Brasil
//
// Cómo funciona:
//  - Los textos de la app se escriben en español (como siempre).
//  - t('Texto en español') devuelve ese texto en el idioma elegido.
//  - Si una traducción falta, se muestra el español (nunca queda vacío).
//  - Los textos fijos del HTML se traducen solos con traducirPagina().
//  - Para textos con datos, se usan marcas: t('Obra activa: {o}', { o: nombre }).
// =====================================================

const IDIOMAS = { es: 'Español', en: 'English', pt: 'Português (Brasil)' };

// Si la persona nunca eligió idioma, se usa el de su celular
function idiomaDelCelular() {
    const codigo = (navigator.language || 'es').slice(0, 2).toLowerCase();
    return IDIOMAS[codigo] ? codigo : 'es';
}

let idioma = IDIOMAS[ajustes.idioma] ? ajustes.idioma : idiomaDelCelular();

// Código completo para el navegador y otros servicios (mapas, Google)
function codigoIdioma() {
    return { es: 'es', en: 'en', pt: 'pt-BR' }[idioma];
}

// ---------- Diccionario: 'español': ['inglés', 'portugués'] ----------
const TRADUCCIONES = {
    // Cámara
    'Activar cámara': ['Enable camera', 'Ativar câmera'],
    'FOTO': ['PHOTO', 'FOTO'],
    'VIDEO': ['VIDEO', 'VÍDEO'],
    'Ajustes de la cámara': ['Camera settings', 'Configurações da câmera'],
    'Ver la última captura en el calendario': ['See the latest capture in the calendar', 'Ver a última captura no calendário'],
    'Galería': ['Gallery', 'Galeria'],
    'Tomar foto': ['Take photo', 'Tirar foto'],
    'Grabar video': ['Record video', 'Gravar vídeo'],
    'Detener': ['Stop', 'Parar'],
    'Detener grabación': ['Stop recording', 'Parar gravação'],
    'Cambiar de cámara': ['Switch camera', 'Trocar câmera'],
    'Girar': ['Flip', 'Virar'],
    'Cámara': ['Camera', 'Câmera'],
    'Calendario': ['Calendar', 'Calendário'],
    'Perfil': ['Profile', 'Perfil'],
    'Detén la grabación antes de cambiar de pantalla.': ['Stop recording before switching screens.', 'Pare a gravação antes de trocar de tela.'],
    'No se pudo encender la cámara ({e}). Revisa los permisos del navegador.': ["Couldn't turn on the camera ({e}). Check the browser permissions.", 'Não foi possível ligar a câmera ({e}). Verifique as permissões do navegador.'],
    'Detén la grabación para cambiar de cámara.': ['Stop recording to switch cameras.', 'Pare a gravação para trocar de câmera.'],
    'O': ['W', 'O'],
    'Buscando dirección…': ['Finding address…', 'Buscando endereço…'],
    'Esperando GPS…': ['Waiting for GPS…', 'Aguardando GPS…'],
    'Este dispositivo no permite obtener la ubicación.': ["This device can't get your location.", 'Este dispositivo não permite obter a localização.'],
    'GPS: {e}. Las fotos saldrán sin ubicación.': ['GPS: {e}. Photos will have no location.', 'GPS: {e}. As fotos sairão sem localização.'],
    'La cámara todavía no está lista.': ["The camera isn't ready yet.", 'A câmera ainda não está pronta.'],
    'Sin permiso de micrófono: los videos se grabarán sin audio.': ['No microphone permission: videos will be recorded without sound.', 'Sem permissão do microfone: os vídeos serão gravados sem áudio.'],
    'Este navegador no permite grabar video.': ["This browser can't record video.", 'Este navegador não permite gravar vídeo.'],
    'No se pudo iniciar la grabación: {e}': ["Couldn't start recording: {e}", 'Não foi possível iniciar a gravação: {e}'],

    // Ajustes rápidos de la cámara
    'QUÉ MOSTRAR EN EL SELLO': ['WHAT TO SHOW ON THE STAMP', 'O QUE MOSTRAR NO CARIMBO'],
    'Minimapa': ['Minimap', 'Minimapa'],
    'Calle': ['Street', 'Rua'],
    'Coordenadas': ['Coordinates', 'Coordenadas'],
    'La obra de cada foto se elige al tomarla. Tus obras se administran en Perfil.': ["Each photo's project is chosen when you take it. Manage your projects in Profile.", 'A obra de cada foto é escolhida ao tirá-la. Suas obras são gerenciadas no Perfil.'],
    'Listo': ['Done', 'Pronto'],
    'Cerrar': ['Close', 'Fechar'],
    'Cancelar': ['Cancel', 'Cancelar'],

    // Calendario
    'Sin obra': ['No project', 'Sem obra'],
    'Mes': ['Month', 'Mês'],
    'Mes anterior': ['Previous month', 'Mês anterior'],
    'Mes siguiente': ['Next month', 'Próximo mês'],
    'Toca el día marcado para ver sus fotos.': ['Tap a marked day to see its photos.', 'Toque no dia marcado para ver as fotos.'],
    'DÍA CON FOTOS': ['DAY WITH PHOTOS', 'DIA COM FOTOS'],
    'Ver obra': ['View project', 'Ver obra'],
    'También se vuelve la obra activa de la cámara. Crea o únete a obras desde Perfil.': ["It also becomes the camera's active project. Create or join projects from Profile.", 'Também vira a obra ativa da câmera. Crie ou entre em obras pelo Perfil.'],
    '1 foto': ['1 photo', '1 foto'],
    '{n} fotos': ['{n} photos', '{n} fotos'],
    '1 día': ['1 day', '1 dia'],
    '{n} días': ['{n} days', '{n} dias'],
    'Sin fotos este mes': ['No photos this month', 'Sem fotos este mês'],
    'Alertas': ['Alerts', 'Alertas'],
    'Sin comentario': ['No comment', 'Sem comentário'],
    '1 alerta': ['1 alert', '1 alerta'],
    '{n} alertas': ['{n} alerts', '{n} alertas'],
    '✓ Sin alertas este día': ['✓ No alerts this day', '✓ Sem alertas neste dia'],
    'Evidencias de hoy': ["Today's evidence", 'Evidências de hoje'],
    'Evidencias del {d}': ['Evidence for {d}', 'Evidências de {d}'],
    'Aún sin evidencias': ['No evidence yet', 'Ainda sem evidências'],
    'Ver equipo ›': ['See team ›', 'Ver equipe ›'],
    'Aún no hay fotos sin obra. Toca «Sin obra» arriba para ver otra obra.': ['There are no photos without a project yet. Tap «No project» above to see another project.', 'Ainda não há fotos sem obra. Toque em «Sem obra» acima para ver outra obra.'],
    'Todavía no tienes fotos. Toma la primera desde la Cámara.': ["You don't have any photos yet. Take the first one from the Camera.", 'Você ainda não tem fotos. Tire a primeira pela Câmera.'],
    'No hay fotos en este mes.': ['There are no photos this month.', 'Não há fotos neste mês.'],

    // Registro y mapa
    'Registro': ['Log', 'Registro'],
    'Mapa': ['Map', 'Mapa'],
    'Toca un pin para ver las fotos de ese lugar.': ['Tap a pin to see the photos from that place.', 'Toque em um pin para ver as fotos desse lugar.'],
    'No se pudo cargar el mapa. Revisa tu conexión a internet.': ["Couldn't load the map. Check your internet connection.", 'Não foi possível carregar o mapa. Verifique sua conexão com a internet.'],
    '1 lugar': ['1 place', '1 lugar'],
    '{n} lugares': ['{n} places', '{n} lugares'],
    'Aún no hay fotos con GPS.': ['No photos with GPS yet.', 'Ainda não há fotos com GPS.'],
    '1 sin GPS (no sale en el mapa)': ['1 without GPS (not on the map)', '1 sem GPS (não aparece no mapa)'],
    '{n} sin GPS (no salen en el mapa)': ['{n} without GPS (not on the map)', '{n} sem GPS (não aparecem no mapa)'],
    'Sin fotos': ['No photos', 'Sem fotos'],

    // Fotos del día
    'Hora de captura': ['Capture time', 'Hora da captura'],
    'De primera a última': ['First to last', 'Da primeira à última'],
    'De última a primera': ['Last to first', 'Da última à primeira'],
    '1 captura pendiente de subir a Drive.': ['1 capture waiting to upload to Drive.', '1 captura aguardando envio ao Drive.'],
    '{n} capturas pendientes de subir a Drive.': ['{n} captures waiting to upload to Drive.', '{n} capturas aguardando envio ao Drive.'],
    'CON GPS': ['WITH GPS', 'COM GPS'],
    'SIN GPS': ['NO GPS', 'SEM GPS'],
    'Sin dirección': ['No address', 'Sem endereço'],
    'Sin ubicación': ['No location', 'Sem localização'],
    '⚠ Alerta': ['⚠ Alert', '⚠ Alerta'],
    '⛑ Plantel': ['⛑ Staff', '⛑ Equipe'],
    '⛑ Plantel técnico': ['⛑ Technical staff', '⛑ Equipe técnica'],
    '✓ En Drive': ['✓ In Drive', '✓ No Drive'],
    '☁ Pendiente': ['☁ Pending', '☁ Pendente'],
    'Solo en el celular': ['Only on the phone', 'Só no celular'],

    // Compartir varias fotos del día
    'Compartir fotos del día': ["Share the day's photos", 'Compartilhar fotos do dia'],
    '1 seleccionada': ['1 selected', '1 selecionada'],
    '{n} seleccionadas': ['{n} selected', '{n} selecionadas'],
    'Marcar todas': ['Select all', 'Marcar todas'],
    'Desmarcar todas': ['Deselect all', 'Desmarcar todas'],
    'Preparando…': ['Preparing…', 'Preparando…'],
    'Compartir ({n})': ['Share ({n})', 'Compartilhar ({n})'],
    'Estas fotos solo están en Drive. Inicia sesión para compartirlas.': ['These photos are only in Drive. Sign in to share them.', 'Estas fotos só estão no Drive. Entre para compartilhá-las.'],
    'Este navegador no permite compartir fotos. Ábrelo desde el celular.': ["This browser can't share photos. Open it on your phone.", 'Este navegador não permite compartilhar fotos. Abra pelo celular.'],
    '1 foto no se envió porque solo está en Drive.': ["1 photo wasn't sent because it's only in Drive.", '1 foto não foi enviada porque só está no Drive.'],
    '{n} fotos no se enviaron porque solo están en Drive.': ["{n} photos weren't sent because they're only in Drive.", '{n} fotos não foram enviadas porque só estão no Drive.'],
    'No se pudo compartir ({e}).':["Couldn't share ({e}).", 'Não foi possível compartilhar ({e}).'],

    // Detalle: deslizar y compartir
    'Foto anterior': ['Previous photo', 'Foto anterior'],
    'Foto siguiente': ['Next photo', 'Próxima foto'],
    'Preparando la foto… intenta de nuevo en un momento.': ['Preparing the photo… try again in a moment.', 'Preparando a foto… tente de novo em instantes.'],
    'Esta foto solo está en Drive. Inicia sesión para compartirla.': ["This photo is only in Drive. Sign in to share it.", 'Esta foto só está no Drive. Entre para compartilhá-la.'],

    // Detalle de una captura
    '‹ Volver': ['‹ Back', '‹ Voltar'],
    'Descargar': ['Download', 'Baixar'],
    'Abrir en Drive': ['Open in Drive', 'Abrir no Drive'],
    'Eliminar': ['Delete', 'Excluir'],
    '✓ En Google Drive': ['✓ In Google Drive', '✓ No Google Drive'],
    '(sin copia en el celular)': ['(no copy on the phone)', '(sem cópia no celular)'],
    '☁ Subiendo a Google Drive': ['☁ Uploading to Google Drive', '☁ Enviando para o Google Drive'],
    '📱 En el celular · se subirá a Drive': ['📱 On the phone · will upload to Drive', '📱 No celular · será enviada ao Drive'],
    '📱 Guardada solo en este celular': ['📱 Saved only on this phone', '📱 Salva só neste celular'],
    'Espera a que termine de subirse para eliminarla.': ['Wait for it to finish uploading before deleting it.', 'Espere o envio terminar para excluí-la.'],
    '¿Eliminar esta foto?': ['Delete this photo?', 'Excluir esta foto?'],
    '¿Eliminar este video?': ['Delete this video?', 'Excluir este vídeo?'],
    'Se borrará de la app y se enviará a la papelera de Google Drive (se puede recuperar desde ahí durante 30 días).': ['It will be removed from the app and sent to the Google Drive trash (it can be recovered from there for 30 days).', 'Será apagada do app e enviada para a lixeira do Google Drive (pode ser recuperada de lá por 30 dias).'],
    'Se borrará de la app. La copia en Google Drive no se tocará porque no hay sesión iniciada.': ["It will be removed from the app. The copy in Google Drive won't be touched because you're not signed in.", 'Será apagada do app. A cópia no Google Drive não será alterada porque você não entrou na conta.'],
    'Se borrará de la app. No se puede deshacer.': ["It will be removed from the app. This can't be undone.", 'Será apagada do app. Não é possível desfazer.'],
    'No se pudo enviar a la papelera de Drive ({e}).\n¿Eliminarla solo de la app?': ["Couldn't send it to the Drive trash ({e}).\nDelete it only from the app?", 'Não foi possível enviar para a lixeira do Drive ({e}).\nExcluir só do app?'],
    'Eliminada.': ['Deleted.', 'Excluída.'],

    // Revisión después de tomar la foto
    'Revisa tu foto': ['Review your photo', 'Revise sua foto'],
    'Revisa tu video': ['Review your video', 'Revise seu vídeo'],
    'Se guardará en': ['Will be saved in', 'Será salva em'],
    'Obra': ['Project', 'Obra'],
    'Cambiar ›': ['Change ›', 'Trocar ›'],
    'El logo del video ya quedó grabado; al cambiar de obra solo cambia la carpeta.': ['The logo is already recorded in the video; changing project only changes the folder.', 'O logo já ficou gravado no vídeo; ao trocar de obra, só muda a pasta.'],
    'Comentario (opcional)': ['Comment (optional)', 'Comentário (opcional)'],
    "Ej.: Vaciado de concreto en veredas f'c=175 kg/cm²": ["E.g.: Concrete pour on sidewalks f'c=175 kg/cm²", "Ex.: Concretagem das calçadas f'c=175 kg/cm²"],
    'Alerta': ['Alert', 'Alerta'],
    'Plantel técnico': ['Technical staff', 'Equipe técnica'],
    'Compartir': ['Share', 'Compartilhar'],
    'Al presionar "Listo", podrás enviar la alerta al grupo de WhatsApp de la obra.': ['When you tap "Done", you can send the alert to the project\'s WhatsApp group.', 'Ao tocar em "Pronto", você poderá enviar o alerta ao grupo de WhatsApp da obra.'],
    '⛑ Foto con el plantel técnico presente: se guardará aparte, en la carpeta "fotos del plantel técnico", lista para el panel fotográfico.': ['⛑ Photo with the technical staff present: it will be saved separately, in the "fotos del plantel técnico" folder, ready for the photo report.', '⛑ Foto com a equipe técnica presente: será salva à parte, na pasta "fotos del plantel técnico", pronta para o relatório fotográfico.'],
    'Descartar': ['Discard', 'Descartar'],
    'Sin logo': ['No logo', 'Sem logo'],
    'Sin obra · carpeta "{c}"': ['No project · folder "{c}"', 'Sem obra · pasta "{c}"'],
    'Crea una obra o únete a una desde Perfil.': ['Create a project or join one from Profile.', 'Crie uma obra ou entre em uma pelo Perfil.'],
    '¿Descartar esta foto? No se guardará.': ["Discard this photo? It won't be saved.", 'Descartar esta foto? Ela não será salva.'],
    '¿Descartar este video? No se guardará.': ["Discard this video? It won't be saved.", 'Descartar este vídeo? Ele não será salvo.'],

    // Compartir por WhatsApp
    'Alerta guardada': ['Alert saved', 'Alerta salvo'],
    '¿Avisar al grupo de WhatsApp de la obra?': ["Notify the project's WhatsApp group?", 'Avisar o grupo de WhatsApp da obra?'],
    '¿Avisar al grupo de WhatsApp?': ['Notify the WhatsApp group?', 'Avisar o grupo de WhatsApp?'],
    '¿Avisar al grupo de WhatsApp de "{o}"?': ['Notify the "{o}" WhatsApp group?', 'Avisar o grupo de WhatsApp de "{o}"?'],
    'Compartir por WhatsApp': ['Share on WhatsApp', 'Compartilhar no WhatsApp'],
    'Ahora no': ['Not now', 'Agora não'],
    '⚠ ALERTA EN OBRA': ['⚠ SITE ALERT', '⚠ ALERTA NA OBRA'],
    'Obra: {o}': ['Project: {o}', 'Obra: {o}'],
    'Ubicación: {u}': ['Location: {u}', 'Localização: {u}'],
    '— Enviado con TIMEDRIVE': ['— Sent with TIMEDRIVE', '— Enviado com o TIMEDRIVE'],

    // Evidencias
    'Volver al calendario': ['Back to calendar', 'Voltar ao calendário'],
    '✎ Portada': ['✎ Cover', '✎ Capa'],
    'COLABORADORES': ['COLLABORATORS', 'COLABORADORES'],
    'EVIDENCIAS': ['EVIDENCE', 'EVIDÊNCIAS'],
    'Sin nombre': ['No name', 'Sem nome'],
    'Foto de las {h}': ['Photo at {h}', 'Foto das {h}'],
    'Video de las {h}': ['Video at {h}', 'Vídeo das {h}'],
    'Mis evidencias': ['My evidence', 'Minhas evidências'],
    'Completa tu cargo en Perfil': ['Add your role in Profile', 'Complete seu cargo no Perfil'],
    'Fotos': ['Photos', 'Fotos'],
    'Videos': ['Videos', 'Vídeos'],
    'Sin fotos este día.': ['No photos this day.', 'Sem fotos neste dia.'],
    'Sin videos este día.': ['No videos this day.', 'Sem vídeos neste dia.'],
    'Integrante': ['Member', 'Integrante'],
    'última {h}': ['last {h}', 'última {h}'],
    'Las evidencias de los demás integrantes aparecerán aquí cuando se active la sincronización del equipo con Drive.': ["Other team members' evidence will appear here once team sync with Drive is turned on.", 'As evidências dos outros integrantes aparecerão aqui quando a sincronização da equipe com o Drive for ativada.'],
    'Yo': ['Me', 'Eu'],
    'Invita a tu equipo desde Perfil › Mis obras.': ['Invite your team from Profile › My projects.', 'Convide sua equipe em Perfil › Minhas obras.'],
    'Solo tú por ahora.': ['Just you for now.', 'Só você por enquanto.'],
    'Foto de portada': ['Cover photo', 'Foto de capa'],
    'Arrastra la foto para moverla y usa el control para acercarla.': ['Drag the photo to move it and use the slider to zoom in.', 'Arraste a foto para movê-la e use o controle para aproximar.'],
    'Elige una foto': ['Choose a photo', 'Escolha uma foto'],
    'Elegir foto': ['Choose photo', 'Escolher foto'],
    'Centrar': ['Center', 'Centralizar'],
    'Quitar': ['Remove', 'Remover'],
    'Guardar portada': ['Save cover', 'Salvar capa'],

    // Instalar como app
    'Instalar TIMEDRIVE en este celular': ['Install TIMEDRIVE on this phone', 'Instalar o TIMEDRIVE neste celular'],
    '✅ TIMEDRIVE quedó instalada. Ábrela desde la pantalla de inicio.': ['✅ TIMEDRIVE is installed. Open it from your home screen.', '✅ O TIMEDRIVE foi instalado. Abra pela tela inicial.'],

    // Perfil: cuenta
    'Tu cuenta, tus obras y cómo se guardan tus fotos.': ['Your account, your projects and how your photos are saved.', 'Sua conta, suas obras e como suas fotos são salvas.'],
    'CUENTA DE GOOGLE': ['GOOGLE ACCOUNT', 'CONTA DO GOOGLE'],
    'Sin sesión': ['Not signed in', 'Não conectado'],
    'Inicia sesión para guardar en Google Drive.': ['Sign in to save to Google Drive.', 'Entre para salvar no Google Drive.'],
    'Iniciar sesión con Google': ['Sign in with Google', 'Entrar com o Google'],
    'Cerrar sesión': ['Sign out', 'Sair'],
    '¿Cerrar la sesión de Google?': ['Sign out of Google?', 'Sair da conta do Google?'],

    // Perfil: mis datos
    'MIS DATOS': ['MY DETAILS', 'MEUS DADOS'],
    'Tu foto aparece en el calendario compartido de la obra.': ["Your photo appears in the project's shared calendar.", 'Sua foto aparece no calendário compartilhado da obra.'],
    'Nombre': ['Name', 'Nome'],
    'Ej.: Ing. Ana Pérez': ['E.g.: Eng. Ana Pérez', 'Ex.: Eng. Ana Pérez'],
    'Cargo': ['Role', 'Cargo'],
    'Elegir…': ['Choose…', 'Escolher…'],
    'Asistente de obra': ['Site assistant', 'Assistente de obra'],
    'Residente de obra': ['Resident engineer', 'Engenheiro residente'],
    'Supervisor de obra': ['Site supervisor', 'Supervisor de obra'],
    'Especialista SSOMA': ['HSE specialist', 'Especialista em SST'],
    'Especialista de calidad': ['Quality specialist', 'Especialista em qualidade'],
    'Practicante': ['Intern', 'Estagiário'],
    'Contratista': ['Contractor', 'Empreiteiro'],
    'Otro': ['Other', 'Outro'],
    'Número de colegiatura': ['Professional license number', 'Número do registro profissional'],
    'Empresa': ['Company', 'Empresa'],
    'Ej.: Constructora XYZ': ['E.g.: XYZ Construction', 'Ex.: Construtora XYZ'],
    'Logo de mi empresa': ['My company logo', 'Logo da minha empresa'],
    'Subir logo': ['Upload logo', 'Enviar logo'],
    'Aparece en tus fotos cuando no estás en una obra, o si la obra no tiene logo. No necesitas iniciar sesión.': ["It appears on your photos when you're not in a project, or if the project has no logo. No sign-in needed.", 'Aparece nas suas fotos quando você não está em uma obra, ou se a obra não tiver logo. Não precisa entrar na conta.'],
    'No se pudo leer esa imagen.': ["Couldn't read that image.", 'Não foi possível ler essa imagem.'],
    '✅ Logo guardado. Ya aparece en tu cámara.': ['✅ Logo saved. It now appears on your camera.', '✅ Logo salvo. Já aparece na sua câmera.'],

    // Perfil: obras
    'MIS OBRAS': ['MY PROJECTS', 'MINHAS OBRAS'],
    '+ Crear obra': ['+ Create project', '+ Criar obra'],
    'Aún no tienes obras. Crea una o abre el enlace de invitación que te envíen.': ["You don't have any projects yet. Create one or open an invite link you receive.", 'Você ainda não tem obras. Crie uma ou abra o link de convite que receber.'],
    'Creada por ti': ['Created by you', 'Criada por você'],
    'Miembro': ['Member', 'Membro'],
    'Activa en la cámara': ['Active on the camera', 'Ativa na câmera'],
    'Activa': ['Active', 'Ativa'],
    'Usar': ['Use', 'Usar'],
    'Invitar': ['Invite', 'Convidar'],
    'Obra activa: {o}': ['Active project: {o}', 'Obra ativa: {o}'],
    'Crear obra': ['Create project', 'Criar obra'],
    'Nombre de la obra': ['Project name', 'Nome da obra'],
    'Ej.: Centro Comercial Norte': ['E.g.: North Shopping Center', 'Ex.: Shopping Center Norte'],
    'Logo de la empresa': ['Company logo', 'Logo da empresa'],
    'Vista previa del logo': ['Logo preview', 'Prévia do logo'],
    'Se creará una carpeta en tu Google Drive. Todos los que invites guardarán sus fotos ahí y verán este logo en su cámara.': ['A folder will be created in your Google Drive. Everyone you invite will save their photos there and see this logo on their camera.', 'Uma pasta será criada no seu Google Drive. Todos que você convidar salvarão as fotos lá e verão este logo na câmera.'],
    'Escribe el nombre de la obra.': ['Enter the project name.', 'Digite o nome da obra.'],
    'Inicia sesión con Google: la obra se crea como una carpeta en tu Drive.': ['Sign in with Google: the project is created as a folder in your Drive.', 'Entre com o Google: a obra é criada como uma pasta no seu Drive.'],
    'Creando…': ['Creating…', 'Criando…'],
    '✅ Obra creada y activa en la cámara. Ahora invita a tu equipo.': ['✅ Project created and active on the camera. Now invite your team.', '✅ Obra criada e ativa na câmera. Agora convide sua equipe.'],
    'No se pudo crear la obra ({e}).': ["Couldn't create the project ({e}).", 'Não foi possível criar a obra ({e}).'],

    // Perfil: invitar
    'Invitar a {o}': ['Invite to {o}', 'Convidar para {o}'],
    'Correos de Gmail (separados por coma)': ['Gmail addresses (comma-separated)', 'E-mails do Gmail (separados por vírgula)'],
    'Dar acceso e invitar': ['Grant access and invite', 'Dar acesso e convidar'],
    'Primero dales acceso con su correo. Después envíales el enlace (por ejemplo, por WhatsApp):': ['First give them access with their email. Then send them the link (for example, on WhatsApp):', 'Primeiro dê acesso com o e-mail deles. Depois envie o link (por exemplo, pelo WhatsApp):'],
    'Compartir enlace de la obra': ['Share project link', 'Compartilhar link da obra'],
    'Escribe al menos un correo.': ['Enter at least one email.', 'Digite pelo menos um e-mail.'],
    'Inicia sesión con Google para dar acceso.': ['Sign in with Google to grant access.', 'Entre com o Google para dar acesso.'],
    'No se pudo invitar a: {l}': ["Couldn't invite: {l}", 'Não foi possível convidar: {l}'],
    '✅ Acceso dado. Google les envió un correo con el enlace.': ['✅ Access granted. Google sent them an email with the link.', '✅ Acesso concedido. O Google enviou um e-mail com o link.'],
    'Únete a la obra "{o}" en TIMEDRIVE': ['Join the project "{o}" on TIMEDRIVE', 'Entre na obra "{o}" no TIMEDRIVE'],
    'Enlace copiado. Pégalo en WhatsApp o en un correo.': ['Link copied. Paste it in WhatsApp or an email.', 'Link copiado. Cole no WhatsApp ou em um e-mail.'],
    'No se pudo compartir el enlace.': ["Couldn't share the link.", 'Não foi possível compartilhar o link.'],
    'Te invito a la obra "{o}" en TIMEDRIVE. Abre este enlace en tu celular para unirte: {l}': ['I\'m inviting you to the project "{o}" on TIMEDRIVE. Open this link on your phone to join: {l}', 'Estou convidando você para a obra "{o}" no TIMEDRIVE. Abra este link no seu celular para entrar: {l}'],

    // Invitación recibida
    'Te invitaron a la obra': ['You were invited to the project', 'Você foi convidado para a obra'],
    'Unirme a la obra': ['Join the project', 'Entrar na obra'],
    'Obra compartida': ['Shared project', 'Obra compartilhada'],
    'Ya eras parte de esta obra. Quedó activa en la cámara.': ['You were already part of this project. It is now active on the camera.', 'Você já fazia parte desta obra. Ela ficou ativa na câmera.'],
    'Falta configurar la clave de API de Google (GOOGLE_API_KEY en google.js) para unirse a obras.': ['The Google API key (GOOGLE_API_KEY in google.js) must be set up to join projects.', 'Falta configurar a chave de API do Google (GOOGLE_API_KEY em google.js) para entrar em obras.'],
    'No se completó la unión a la obra.': ["Joining the project wasn't completed.", 'A entrada na obra não foi concluída.'],
    'Elegiste otra carpeta. Vuelve a abrir el enlace y elige la carpeta de la obra.': ['You chose a different folder. Open the link again and choose the project folder.', 'Você escolheu outra pasta. Abra o link de novo e escolha a pasta da obra.'],
    '✅ Te uniste a "{o}". Su logo ya aparece en tu cámara.': ['✅ You joined "{o}". Its logo now appears on your camera.', '✅ Você entrou em "{o}". O logo já aparece na sua câmera.'],
    'No se pudo abrir la ventana de Google ({e}).': ["Couldn't open the Google window ({e}).", 'Não foi possível abrir a janela do Google ({e}).'],
    'Selecciona la carpeta de la obra y presiona "Seleccionar"': ['Choose the project folder and press "Select"', 'Escolha a pasta da obra e toque em "Selecionar"'],

    // Perfil: guardado
    'GUARDADO': ['STORAGE', 'ARMAZENAMENTO'],
    'Google Drive de la obra': ["Project's Google Drive", 'Google Drive da obra'],
    'Recomendado. Si no hay internet, se sube después.': ["Recommended. If there's no internet, it uploads later.", 'Recomendado. Sem internet, é enviado depois.'],
    'Solo en este celular': ['Only on this phone', 'Só neste celular'],
    'Si pierdes el celular, pierdes las fotos.': ['If you lose the phone, you lose the photos.', 'Se perder o celular, perde as fotos.'],
    'Guardar copia en el celular': ['Keep a copy on the phone', 'Manter uma cópia no celular'],
    'Subir solo con WiFi': ['Upload only on Wi-Fi', 'Enviar só com Wi-Fi'],
    'Calidad de foto': ['Photo quality', 'Qualidade da foto'],
    'Alta': ['High', 'Alta'],
    'Normal (ocupa menos)': ['Normal (uses less space)', 'Normal (ocupa menos)'],
    'Subir pendientes': ['Upload pending', 'Enviar pendentes'],
    'Subir pendientes ({n})': ['Upload pending ({n})', 'Enviar pendentes ({n})'],
    'No hay pendientes': ['Nothing pending', 'Nada pendente'],
    'TIMEDRIVE · prototipo ·': ['TIMEDRIVE · prototype ·', 'TIMEDRIVE · protótipo ·'],
    'Política de privacidad': ['Privacy policy', 'Política de privacidade'],

    // Perfil: idioma
    'IDIOMA': ['LANGUAGE', 'IDIOMA'],
    'Idioma de la app': ['App language', 'Idioma do app'],
    'También cambia el idioma de la fecha y la dirección del sello.': ['It also changes the language of the date and address on the stamp.', 'Também muda o idioma da data e do endereço no carimbo.'],

    // Subida a Drive
    'No se pudo guardar la captura ({e}).': ["Couldn't save the capture ({e}).", 'Não foi possível salvar a captura ({e}).'],
    'Inicia sesión con Google para subir las capturas pendientes.': ['Sign in with Google to upload pending captures.', 'Entre com o Google para enviar as capturas pendentes.'],
    'Esperando WiFi para subir.': ['Waiting for Wi-Fi to upload.', 'Aguardando Wi-Fi para enviar.'],
    'Sin internet: se subirá cuando vuelva la señal.': ['No internet: it will upload when the signal is back.', 'Sem internet: será enviado quando o sinal voltar.'],
    'No hay capturas pendientes.': ['No pending captures.', 'Não há capturas pendentes.'],
    'Se subieron {s}. {f} quedaron pendientes y se reintentarán.': ['{s} uploaded. {f} are still pending and will be retried.', '{s} enviados. {f} ficaram pendentes e serão reenviados.'],
    '✅ 1 archivo subido a Google Drive.': ['✅ 1 file uploaded to Google Drive.', '✅ 1 arquivo enviado ao Google Drive.'],
    '✅ {n} archivos subidos a Google Drive.': ['✅ {n} files uploaded to Google Drive.', '✅ {n} arquivos enviados ao Google Drive.'],
    'Guardada en Google Drive': ['Saved to Google Drive', 'Salva no Google Drive'],
    'Subiendo a Google Drive…': ['Uploading to Google Drive…', 'Enviando para o Google Drive…'],
    'No se pudo subir a Drive: se reintentará cuando haya señal': ["Couldn't upload to Drive: it will retry when there's signal", 'Não foi possível enviar ao Drive: tentará de novo quando houver sinal'],
    'Guardada en el celular. Se subirá a Drive al iniciar sesión.': ['Saved on the phone. It will upload to Drive when you sign in.', 'Salva no celular. Será enviada ao Drive quando você entrar.'],
    'Guardada solo en este celular': ['Saved only on this phone', 'Salva só neste celular'],

    // Inicio de sesión
    'Google todavía está cargando. Intenta de nuevo en unos segundos.': ['Google is still loading. Try again in a few seconds.', 'O Google ainda está carregando. Tente de novo em alguns segundos.'],
    'No se completó el inicio de sesión ({e}).': ["Sign-in wasn't completed ({e}).", 'O login não foi concluído ({e}).'],
    'Google rechazó el inicio de sesión: {e}': ['Google rejected the sign-in: {e}', 'O Google recusou o login: {e}'],
    'Necesitas aceptar el permiso de Google Drive para guardar las fotos.': ['You need to accept the Google Drive permission to save photos.', 'Você precisa aceitar a permissão do Google Drive para salvar as fotos.'],
    '✅ Sesión iniciada. Tus capturas se guardarán en Google Drive.': ['✅ Signed in. Your captures will be saved to Google Drive.', '✅ Login feito. Suas capturas serão salvas no Google Drive.'],
    'Sesión cerrada. Las capturas quedarán pendientes en el celular.': ['Signed out. Captures will stay pending on the phone.', 'Você saiu. As capturas ficarão pendentes no celular.']
};

// Traduce un texto. vars reemplaza las marcas {n}, {o}, {e}…
function t(texto, vars) {
    let resultado = texto;
    if (idioma !== 'es' && TRADUCCIONES[texto]) {
        resultado = TRADUCCIONES[texto][idioma === 'en' ? 0 : 1];
    }
    if (vars) {
        resultado = resultado.replace(/\{(\w+)\}/g, (marca, clave) => (clave in vars ? vars[clave] : marca));
    }
    return resultado;
}

// Singular o plural: tn(3, '1 foto', '{n} fotos') → "3 photos"
function tn(n, uno, varios) {
    return n === 1 ? t(uno) : t(varios, { n: n });
}

// ---------- Meses y días ----------
// Se cambian "por dentro" las listas de estado.js, así todo el código que ya las usa
// (sello, calendario, compartir) sale en el idioma elegido sin tocarlo.
const NOMBRES_FECHA = {
    es: {
        meses: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'],
        mesesLargos: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
            'septiembre', 'octubre', 'noviembre', 'diciembre'],
        dias: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
        semana: ['L', 'M', 'M', 'J', 'V', 'S', 'D']
    },
    en: {
        meses: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
        mesesLargos: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
            'September', 'October', 'November', 'December'],
        dias: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        semana: ['M', 'T', 'W', 'T', 'F', 'S', 'S']
    },
    pt: {
        meses: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
        mesesLargos: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
            'setembro', 'outubro', 'novembro', 'dezembro'],
        dias: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
        semana: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
    }
};

function prepararFechas() {
    const n = NOMBRES_FECHA[idioma];
    MESES.splice(0, 12, ...n.meses);
    MESES_LARGOS.splice(0, 12, ...n.mesesLargos);
    DIAS_LARGOS.splice(0, 7, ...n.dias);
    document.querySelectorAll('.semana span').forEach((letra, i) => { letra.textContent = n.semana[i]; });
}

// "20 de noviembre" / "November 20" / "20 de novembro"
function textoDiaMes(fecha) {
    const mes = MESES_LARGOS[fecha.getMonth()];
    return idioma === 'en' ? mes + ' ' + fecha.getDate() : fecha.getDate() + ' de ' + mes;
}

// ---------- Textos fijos del HTML ----------
// Se recuerda el texto original (español) de cada elemento para poder
// cambiar de idioma las veces que se quiera.
const textosOriginales = new WeakMap();
const ATRIBUTOS_TRADUCIBLES = ['placeholder', 'aria-label', 'alt', 'title'];

function traducirPagina(raiz = document.body) {
    const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let nodo;
    while ((nodo = recorrido.nextNode())) {
        if (!textosOriginales.has(nodo)) {
            if (!TRADUCCIONES[nodo.data.trim()]) continue;
            textosOriginales.set(nodo, nodo.data);
        }
        const original = textosOriginales.get(nodo);
        const limpio = original.trim();
        // Se conservan los espacios de alrededor para no romper el diseño
        nodo.data = original.replace(limpio, t(limpio));
    }

    ATRIBUTOS_TRADUCIBLES.forEach((atributo) => {
        const guardado = 'data-es-' + atributo;
        raiz.querySelectorAll('[' + atributo + ']').forEach((elemento) => {
            if (!elemento.hasAttribute(guardado)) {
                if (!TRADUCCIONES[elemento.getAttribute(atributo)]) return;
                elemento.setAttribute(guardado, elemento.getAttribute(atributo));
            }
            elemento.setAttribute(atributo, t(elemento.getAttribute(guardado)));
        });
    });

    document.documentElement.lang = codigoIdioma();
}

// ---------- Cambiar de idioma ----------
function cambiarIdioma(nuevo) {
    if (!IDIOMAS[nuevo] || nuevo === idioma) return;
    idioma = nuevo;
    ajustes.idioma = nuevo;
    guardarAjustes();
    prepararFechas();
    traducirPagina();

    // Textos que pone el código (se vuelven a dibujar en el nuevo idioma)
    actualizarCuentaUI();
    if (grabando) {
        etiquetaDisparo.textContent = t('Detener');
        disparador.setAttribute('aria-label', t('Detener grabación'));
    } else {
        etiquetaDisparo.textContent = t(modo === 'foto' ? 'Tomar foto' : 'Grabar video');
        disparador.setAttribute('aria-label', etiquetaDisparo.textContent);
    }
    refrescarUltimaMiniatura();
    if (pantallaActual === 'perfil') renderPerfil();
    if (pantallaActual === 'calendario') renderCalendario();
    if (pantallaActual === 'dia') renderDia();
    if (pantallaActual === 'evidencias') renderEvidencias();
    if (pantallaActual === 'lugar') renderLugar();

    // La dirección del sello se vuelve a pedir en el nuevo idioma
    if (latitud !== null) {
        ultimaGeoLat = null;
        actualizarDireccion();
    }
}

// Selector en Perfil
const selectorIdioma = document.getElementById('ajuste-idioma');
selectorIdioma.value = idioma;
selectorIdioma.addEventListener('change', () => cambiarIdioma(selectorIdioma.value));

// Al abrir la app
prepararFechas();
traducirPagina();
