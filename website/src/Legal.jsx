export const legalTitles = {
  privacidad: 'Privacidad',
  terminos: 'Términos de uso',
  aviso: 'Aviso legal',
};

function Contact({ email }) {
  return email ? (
    <p>
      Para consultas y solicitudes: <a href={`mailto:${email}`}>{email}</a>.
    </p>
  ) : (
    <p>
      Canal de contacto: por definir. No hay un correo de contacto publicado en
      esta versión.
    </p>
  );
}

export default function Legal({ page, config }) {
  return (
    <article className="legal-page container">
      <a className="back-link" href="#/">
        ← Volver al inicio
      </a>
      <p className="draft-label">Borrador — pendiente de revisión legal</p>
      <h1 tabIndex="-1">{legalTitles[page]}</h1>
      <p className="muted">Versión del 1 de diciembre de 2026 · Equipo AlDía</p>
      {page === 'privacidad' && (
        <>
          <p>
            Esta página describe el sitio público y la implementación actual de
            la app, la API y el portal de AlDía. La configuración de un futuro
            servicio municipal, su base jurídica y los acuerdos sobre
            responsabilidades están por definir.
          </p>
          <h2>Datos del sitio público</h2>
          <p>
            Este sitio no incluye formularios, analítica, mapas externos ni
            fuentes de terceros. La calculadora funciona en su navegador y no
            envía sus valores a AlDía. El proveedor de alojamiento podría
            procesar datos técnicos de acceso; proveedor y retención: por
            definir al desplegar.
          </p>
          <h2>Datos de los reportes</h2>
          <p>
            Se guardan la foto, categoría, ubicación del problema, descripción
            opcional, fechas de captura y creación, comprobaciones del
            verificador, huella de imagen, estado, asignación e historial. La
            API puede vincular el reporte a un identificador interno de cuenta
            si usted inicia sesión.
          </p>
          <p>
            Las fotos se orientan y se vuelven a codificar sin metadatos de
            origen, incluidos EXIF y GPS. Esto no elimina personas, placas ni
            texto visible: el desenfoque y la supresión automáticos no están
            implementados. Evite incluirlos.
          </p>
          <h2>Inicio de sesión y alias</h2>
          <p>
            El inicio de sesión con código telefónico está implementado para
            desarrollo; el envío real de códigos no está configurado. El número
            completo se procesa transitoriamente y no se guarda en la base de
            datos. Se conserva un hash con clave del teléfono y sus dos últimos
            dígitos, además de identificadores internos y resúmenes
            criptográficos del dispositivo, códigos y sesiones. Estos datos son
            seudónimos, no anónimos.
          </p>
          <p>
            El alias es opcional y privado por defecto. Si usted elige hacerlo
            público, se guarda una copia como nombre público en los reportes
            nuevos. Cambiar esa preferencia o cerrar sesión no retira las copias
            anteriores. La app conserva credenciales en almacenamiento seguro y
            borradores y seguimientos en el dispositivo.
          </p>
          <h2>Para qué se usan y quién accede</h2>
          <p>
            Los datos permiten recibir y comprobar reportes, detectar fotos
            similares, dar seguimiento, gestionar el trabajo municipal y
            autenticar cuentas. Las ubicaciones, fotos, descripciones e
            historial público son consultables públicamente; el alias solo se
            muestra si fue autorizado. Las notas internas son para el personal
            autorizado. Los identificadores internos de la cuenta ciudadana no
            se publican en las respuestas, exportaciones ni vistas del personal.
          </p>
          <p>
            El personal municipal usa cuentas nominales con roles de operador,
            supervisor o administrador. Se almacenan contraseñas mediante
            Argon2id, sesiones y auditorías de acceso. El historial público
            actualmente puede mostrar el nombre de cuenta del personal. El
            equipo técnico y los operadores de infraestructura pueden acceder a
            datos en la medida necesaria para su mantenimiento; los responsables
            concretos y las condiciones de cada despliegue están por definir.
          </p>
          <h2>Conservación</h2>
          <p>
            No hay una política de retención definitiva ni tareas automáticas de
            borrado implementadas. La propuesta operativa plantea conservar
            reportes resueltos o cerrados y fotos por 180 días, revisar abiertos
            cada 90 días, auditorías de autenticación por 90 días, registros de
            aplicación por 14 días y copias de seguridad por 30 días. Requiere
            aprobación municipal e implementación; no describe un borrado que ya
            ocurra.
          </p>
          <p>
            Las sesiones ciudadanas vencen a los 90 días y las del personal a
            las 12 horas; se comprueban al usarlas. La retención definitiva de
            cuentas y alias está por definir.
          </p>
          <h2>Solicitudes sobre sus datos</h2>
          <p>
            Usted puede solicitar información, corrección o retiro de contenido
            que le afecte. El procedimiento, verificación de identidad, plazos y
            responsable de tramitación están por definir. No hay una función de
            autoservicio para borrar cuentas ni retirar alias de reportes
            anteriores. Una eliminación debe contemplar base de datos, fotos,
            historial y copias de seguridad.
          </p>
          <Contact email={config.email} />
        </>
      )}
      {page === 'terminos' && (
        <>
          <p>
            AlDía es un proyecto en desarrollo para comunicar problemas de la
            vía pública mediante fotos y dar seguimiento al trabajo municipal.
            La disponibilidad de la app y del portal depende de la etapa del
            proyecto y del despliegue de cada municipio.
          </p>
          <h2>Uso responsable</h2>
          <p>
            Envíe información que, según su conocimiento, describa un problema
            real. Confirme la ubicación y elija una categoría adecuada. Tome la
            foto desde un lugar seguro y respete la propiedad y las reglas de
            tránsito. No se exponga para obtener una imagen.
          </p>
          <h2>Contenido que no debe enviar</h2>
          <p>
            No use personas como sujeto del reporte. No incluya datos
            personales, números de teléfono, documentos, placas legibles,
            imágenes íntimas, amenazas, acoso, discriminación ni contenido
            ilegal. No suplante a otras personas, manipule evidencia para
            engañar, envíe publicidad ni intente eludir las comprobaciones del
            sistema. Envíe únicamente contenido que tenga derecho a compartir
            públicamente.
          </p>
          <h2>Publicación y gestión</h2>
          <p>
            La foto, ubicación, descripción e historial público pueden ser
            consultados por otras personas. Un alias será público en reportes
            nuevos solo si usted lo autoriza. Las funciones de moderación
            permiten ocultar reportes; la política y el procedimiento
            definitivos de moderación están por definir antes de un piloto con
            datos reales.
          </p>
          <p>
            Al enviar contenido, usted permite su procesamiento y publicación
            para gestionar el reporte y mostrar su seguimiento. Las condiciones
            definitivas de licencia y conservación están pendientes de revisión
            legal.
          </p>
          <h2>Alcance del reporte</h2>
          <p>
            Un reporte es información ciudadana. No constituye una denuncia
            formal, una gestión administrativa con efectos legales ni un canal
            de emergencias. Utilice los canales oficiales correspondientes
            cuando sean necesarios. AlDía no garantiza una respuesta municipal,
            una reparación, un plazo de atención ni el cobro de una garantía.
          </p>
          <h2>Verificación y disponibilidad</h2>
          <p>
            Las comprobaciones automáticas revisan consistencia y condiciones de
            uso de la foto. Pueden aceptar información incorrecta o rechazar una
            foto útil; no certifican la verdad de la escena. El reconocimiento
            de categoría mediante imágenes y la foto de cierre están en
            desarrollo. El servicio puede cambiar o interrumpirse mientras se
            construye.
          </p>
          <h2>Responsabilidades y contacto</h2>
          <p>
            Responsable del proyecto: Equipo AlDía. Entidad operadora de cada
            despliegue, condiciones definitivas, jurisdicción aplicable y
            mecanismo de resolución de controversias: por definir y pendientes
            de revisión legal.
          </p>
          <Contact email={config.email} />
        </>
      )}
      {page === 'aviso' && (
        <>
          <p>
            AlDía es un proyecto en desarrollo de un equipo de estudiantes.
            Todavía no existe una entidad legal constituida para el proyecto.
          </p>
          <h2>Responsable</h2>
          <p>
            Equipo AlDía. Domicilio legal, registro, identificación tributaria y
            representación legal: por definir. La publicación de este sitio no
            implica respaldo institucional de una municipalidad ni de las
            entidades citadas.
          </p>
          <h2>Información e imágenes</h2>
          <p>
            Las funcionalidades disponibles y las que están en desarrollo se
            distinguen en este sitio. Las escenas de la calle son imágenes
            ilustrativas generadas con inteligencia artificial; no documentan
            reportes reales ni reparaciones ejecutadas por una municipalidad.
          </p>
          <p>
            Las cifras públicas incluyen sus fuentes y contexto. La calculadora
            usa supuestos ajustables: sus resultados son estimaciones, no
            resultados de un piloto ni una oferta económica.
          </p>
          <h2>Contacto y condiciones pendientes</h2>
          <Contact email={config.email} />
          <p>
            Las condiciones legales definitivas, la distribución de
            responsabilidades con cada municipio y los canales de atención
            deberán establecerse antes de un despliegue con datos reales.
          </p>
        </>
      )}
    </article>
  );
}
