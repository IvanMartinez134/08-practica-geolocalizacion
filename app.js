// app.js - Lógica de UI, flujo de pre-permiso y Plan B
(function () {
  'use strict';

  // --- Referencias al DOM ---
  const btnAdjuntar = document.getElementById('btn-adjuntar');
  const tarjetaPrePermiso = document.getElementById('tarjeta-pre-permiso');
  const btnConfirmar = document.getElementById('btn-confirmar-ubicacion');
  const btnCancelar = document.getElementById('btn-cancelar-permiso');
  const panelResultado = document.getElementById('panel-resultado');
  const coordsTexto = document.getElementById('coords-texto');
  const precisionTexto = document.getElementById('precision-texto');
  const calidadBadge = document.getElementById('calidad-badge');
  const mensajeEstado = document.getElementById('mensaje-estado');
  const cargando = document.getElementById('cargando');
  const panelManual = document.getElementById('panel-manual');
  const manualHint = document.getElementById('manual-hint');
  const selectorZona = document.getElementById('selector-zona');
  const manualResultado = document.getElementById('manual-resultado');
  const ayudaPermiso = document.getElementById('ayuda-permiso');

  // --- Utilidades de UI ---
  function mostrar(elemento) {
    elemento.classList.remove('oculto');
  }

  function ocultar(elemento) {
    elemento.classList.add('oculto');
  }

  function establecerMensaje(texto, tipo) {
    mensajeEstado.textContent = texto || '';
    mensajeEstado.className = 'mensaje' + (tipo ? ' mensaje-' + tipo : '');
  }

  function mostrarCargando(texto) {
    cargando.textContent = texto || 'Cargando...';
    mostrar(cargando);
  }

  function ocultarCargando() {
    ocultar(cargando);
  }

  // --- Diagnóstico de precisión (coords.accuracy) ---
  function renderizarResultadoUbicacion(ubicacion) {
    mostrar(panelResultado);

    coordsTexto.textContent =
      ubicacion.latitud.toFixed(6) + ', ' + ubicacion.longitud.toFixed(6);
    precisionTexto.textContent = '± ' + ubicacion.precisionMetros + ' metros';

    if (ubicacion.precisionMetros < 30) {
      calidadBadge.textContent = 'Precisión GPS Alta';
      calidadBadge.className = 'badge badge-alta';
    } else {
      calidadBadge.textContent = 'Ubicación Aproximada (Wi-Fi / IP)';
      calidadBadge.className = 'badge badge-aprox';
    }
  }

  // --- Plan B: degradación elegante ---
  function habilitarSelectorManualZona(mensaje) {
    mostrar(panelManual);
    manualHint.textContent =
      mensaje || 'Selecciona tu estado manualmente para continuar sin GPS.';
  }

  // --- Lectura real de la ubicación (siempre desde un clic) ---
  function solicitarUbicacion() {
    ocultar(tarjetaPrePermiso);
    mostrarCargando('Obteniendo coordenadas...');
    establecerMensaje('Obteniendo coordenadas del dispositivo...', 'info');

    obtenerUbicacionActual({ enableHighAccuracy: true, timeout: 8000 })
      .then(function (ubicacion) {
        ocultarCargando();
        renderizarResultadoUbicacion(ubicacion);
        establecerMensaje('Ubicación obtenida correctamente.', 'exito');
      })
      .catch(function (error) {
        ocultarCargando();
        establecerMensaje(error.message, 'error');
        habilitarSelectorManualZona(
          'No pudimos obtener tu ubicación. Selecciona tu estado manualmente.'
        );
      });
  }

  // --- Botón principal: consulta el estado del permiso antes de disparar ---
  btnAdjuntar.addEventListener('click', function () {
    ocultar(tarjetaPrePermiso);
    ocultar(panelManual);
    ocultar(ayudaPermiso);
    establecerMensaje('Consultando el estado del permiso de ubicación...', 'info');

    consultarEstadoPermisoGeo()
      .then(function (estado) {
        if (estado === 'granted') {
          solicitarUbicacion();
        } else if (estado === 'prompt') {
          establecerMensaje(
            'Antes de continuar, revisa por qué necesitamos tu ubicación.',
            'aviso'
          );
          mostrar(tarjetaPrePermiso);
        } else {
          // estado === 'denied'
          establecerMensaje(
            'El permiso de ubicación está bloqueado en este navegador.',
            'error'
          );
          habilitarSelectorManualZona(
            'Permiso bloqueado. Selecciona tu estado manualmente.'
          );
          mostrar(ayudaPermiso);
        }
      })
      .catch(function () {
        // Ante cualquier fallo de la Permissions API, tratamos como 'prompt'.
        mostrar(tarjetaPrePermiso);
      });
  });

  // --- Confirmación dentro de la tarjeta de pre-permiso ---
  btnConfirmar.addEventListener('click', function () {
    solicitarUbicacion();
  });

  // --- Cancelar en la tarjeta de pre-permiso ---
  btnCancelar.addEventListener('click', function () {
    ocultar(tarjetaPrePermiso);
    establecerMensaje(
      'No compartiste tu ubicación. Puedes elegir tu estado manualmente.',
      'aviso'
    );
    habilitarSelectorManualZona(
      'Selecciona tu estado para continuar sin usar el GPS.'
    );
  });

  // --- Selector manual de estado (Plan B) ---
  selectorZona.addEventListener('change', function () {
    var estado = selectorZona.value;

    if (!estado) {
      ocultar(manualResultado);
      manualResultado.textContent = '';
      return;
    }

    manualResultado.textContent = 'Estado seleccionado: ' + estado;
    mostrar(manualResultado);
    establecerMensaje('Usando ubicación manual (estado): ' + estado + '.', 'exito');
  });

  // --- Registro del Service Worker ---
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (error) {
        console.warn('[SW] No se pudo registrar el Service Worker:', error);
      });
    });
  }
})();
