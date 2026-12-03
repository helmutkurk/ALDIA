import { Architecture } from './components.jsx';

export default function Technology() {
  return (
    <article className="technology-page container">
      <a className="back-link" href="#/">
        ← Volver al inicio
      </a>
      <p className="kicker">Tecnología</p>
      <h1 tabIndex="-1">
        Una arquitectura clara.
        <br />
        Un alcance verificable.
      </h1>
      <p className="lead">
        La app, el portal y el verificador se conectan mediante una API. Aquí
        distinguimos lo implementado de lo que todavía estamos construyendo.
      </p>
      <Architecture />
      <div className="technology-details">
        <section>
          <h2>App ciudadana</h2>
          <p>
            Flutter con destinos Android e iOS. Incluye captura del reporte,
            ubicación, categoría, descripción opcional, borradores y envíos
            pendientes en el dispositivo, además de consulta y seguimiento de
            reportes. La disponibilidad para descargar depende de la publicación
            en cada plataforma.
          </p>
          <p>
            El inicio de sesión telefónico existe para desarrollo. El envío real
            de códigos y su puesta en producción siguen sin configurar.
          </p>
        </section>
        <section>
          <h2>API y datos</h2>
          <p>
            Python con FastAPI, SQLAlchemy y migraciones Alembic. SQLite se usa
            en desarrollo y pruebas; PostgreSQL es el destino de producción. La
            validación en una instalación real de producción sigue pendiente.
          </p>
          <p>
            La API guarda reportes y su historial, aplica las transiciones
            permitidas, asignaciones y permisos, y compara huellas de imágenes
            de la misma categoría en ubicaciones próximas para detectar
            duplicados.
          </p>
        </section>
        <section>
          <h2>Verificador: heurísticas hoy</h2>
          <p>
            El servicio interno en Python comprueba formato, dimensiones,
            nitidez, exposición, antigüedad declarada y coherencia de los
            metadatos disponibles. La ubicación se contrasta con áreas
            geográficas amplias; no demuestra dónde se tomó la foto. La ausencia
            de EXIF no causa un rechazo por sí sola.
          </p>
          <p>
            El reconocimiento visual de la categoría no está implementado: hoy
            se acepta la categoría si pertenece a la lista admitida. El modo de
            modelo, incluida la alternativa con embeddings en revisión, no está
            integrado ni tiene precisión validada. No publicamos métricas de
            reconocimiento.
          </p>
          <p>
            Las comprobaciones no certifican autenticidad. Ante una caída del
            verificador, la API conserva el reporte pendiente; todavía no hay un
            proceso automático de reintento de verificación.
          </p>
        </section>
        <section>
          <h2>Portal e interoperabilidad</h2>
          <p>
            El portal usa JavaScript, Vite y Leaflet. Ofrece mapa, filtros,
            consulta, asignación manual, estados e historial; exportación CSV y
            una vista de lectura Open311 GeoReport v2 de reportes verificados.
          </p>
          <p>
            Las reglas automáticas por zona y categoría y el envío por entidad
            están en desarrollo. Open311 permite que otros sistemas consulten
            datos; no implica una integración municipal ya desplegada. La carga
            de una foto de cierre tampoco está implementada.
          </p>
        </section>
        <section>
          <h2>Cuentas del personal</h2>
          <p>
            Cuentas nominales con roles de operador, supervisor y administrador.
            Las contraseñas se guardan mediante Argon2id. Las sesiones vencen a
            las 12 horas y son revocables; cerrar sesión o cambiar credenciales
            o permisos invalida las sesiones correspondientes. Las escrituras
            del portal usan protección CSRF.
          </p>
        </section>
        <section>
          <h2>Privacidad desde la implementación</h2>
          <p>
            Las fotos se vuelven a codificar sin EXIF ni otros metadatos de
            origen. El almacenamiento de fotos es privado en el servidor y se
            accede mediante la API. La ubicación y el contenido de un reporte
            público siguen siendo públicos.
          </p>
          <p>
            El número de celular no se guarda completo: el inicio de sesión
            conserva un hash con clave y dos dígitos finales. El alias es
            privado salvo elección explícita para nuevos reportes. No se han
            implementado el desenfoque de caras o placas, el borrado automático
            por retención ni la eliminación de cuentas por autoservicio.
          </p>
          <p>
            Las propuestas de conservación y los responsables de cada despliegue
            requieren definición antes de usar datos reales. Consulta el{' '}
            <a href="#/legal/privacidad">borrador de privacidad</a>.
          </p>
        </section>
        <section>
          <h2>Comprobaciones continuas</h2>
          <p>
            GitHub Actions ejecuta las comprobaciones del repositorio: análisis
            de código, pruebas y compilaciones según cada componente. La
            integración continua no es una certificación de seguridad, una
            garantía de disponibilidad ni evidencia de capacidad en producción.
          </p>
        </section>
      </div>
    </article>
  );
}
