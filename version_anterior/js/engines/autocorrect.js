/* ==========================================================================
   MODULE: AUTOCORRECCIÓN ORTOGRÁFICA, TYPOS & ABREVIATURAS TELECOM
   Motor híbrido: reglas exactas + fuzzy matching (Damerau-Levenshtein <= 1)
   ========================================================================== */
window.BO_MODULES = window.BO_MODULES || {};

(function() {
    // Vocabulario base curado (español general + soporte técnico telecom)
    // Se complementa automáticamente con BO_DATASET al inicializar.
    const BASE_VOCAB = [
        'acceso', 'acceder', 'activa', 'activar', 'activo', 'activos', 'actual', 'actualiza',
        'actualizar', 'actualización', 'adecuado', 'adicional', 'adquirir', 'afectado', 'agendamiento',
        'alarma', 'alarmado', 'alarmados', 'alerta', 'alertas', 'alineado', 'ambos', 'ancho',
        'anterior', 'anteriores', 'apaga', 'apagado', 'apagar', 'apagó', 'aplicaciones', 'aplicación',
        'aprovisionamiento', 'asignado', 'asimismo', 'atención', 'atendió', 'atenuación', 'audio',
        'aumenta', 'automático', 'avería', 'averías', 'ayuda', 'banda', 'bandas', 'batería',
        'bajada', 'bloqueo', 'botón', 'brinda', 'buenas', 'buzón', 'cableado', 'cablear', 'cables',
        'caída', 'caídas', 'calidad', 'cámara', 'cámaras', 'cambia', 'cambio', 'cambió', 'canal',
        'canales', 'cancelar', 'canceló', 'captura', 'carga', 'cargar', 'celular', 'celulares',
        'cercano', 'cerrar', 'cierra', 'clave', 'cliente', 'clientes', 'cobertura', 'código',
        'códigos', 'comenta', 'comparte', 'compartir', 'completo', 'comprueba', 'comunicación',
        'comunicaremos', 'comunicó', 'conecta', 'conectado', 'conectados', 'conectar', 'conectividad',
        'conectó', 'conexión', 'configura', 'configuración', 'configurar', 'configuró', 'confirma',
        'confirmar', 'confirmó', 'consulta', 'consumo', 'contacto', 'contesta', 'contestar',
        'continúa', 'contratada', 'contratado', 'control', 'coordina', 'coordinó', 'corporativo',
        'correcto', 'correctamente', 'corregir', 'correo', 'correos', 'corriente', 'corta', 'cortes',
        'crónica', 'cuando', 'cuenta', 'cuentas', 'cumple', 'datos', 'debido', 'decodificador',
        'defecto', 'degradación', 'demora', 'derivación', 'derivado', 'derivar', 'derivó',
        'desalineado', 'descarte', 'descartes', 'descarga', 'desconecta', 'desconectado',
        'desconectar', 'desconectó', 'desconexiones', 'descripción', 'desde', 'desea', 'después',
        'detecta', 'detectado', 'detiene', 'devolución', 'devuelva', 'devolver', 'diagnóstico',
        'diferente', 'directamente', 'directo', 'disponibilidad', 'disponible', 'dispositivo',
        'dispositivos', 'distancia', 'domicilio', 'donde', 'duplicado', 'durante', 'educa', 'educó',
        'efectúa', 'efectuó', 'ejecución', 'eléctrica', 'eléctrico', 'enchufe', 'enciende',
        'encendido', 'encendió', 'encuentra', 'energía', 'enojada', 'enojado', 'entorno', 'entrar',
        'envía', 'enviar', 'envió', 'equipo', 'equipos', 'errado', 'error', 'errores', 'escalamiento',
        'escritorio', 'escucha', 'escuchan', 'espera', 'esperando', 'estable', 'estado', 'estándar',
        'estuvo', 'etiqueta', 'etiquetas', 'evento', 'evidencia', 'exige', 'éxito', 'explica',
        'explicó', 'externo', 'fábrica', 'facilidades', 'falla', 'fallas', 'falta', 'fecha',
        'fibra', 'físico', 'físicos', 'flujo', 'frecuente', 'frecuentes', 'fuente', 'fuera',
        'funciona', 'funcionando', 'funcionar', 'general', 'genera', 'generada', 'generado',
        'generar', 'generó', 'gráfica', 'guía', 'habitación', 'hacer', 'hacia', 'hardware',
        'hasta', 'herramienta', 'historial', 'horario', 'horarios', 'imagen', 'inalámbrica',
        'inalámbricamente', 'inalámbrico', 'inalámbricos', 'inconveniente', 'indica', 'indicado',
        'indicar', 'indicó', 'información', 'informa', 'informó', 'ingresa', 'ingresar', 'ingresó',
        'inicio', 'inmediato', 'instalación', 'instalado', 'intenta', 'intentar', 'intento',
        'intentó', 'interferencia', 'interlocución', 'intermitencia', 'intermitente', 'internet',
        'interno', 'ip', 'lámpara', 'latencia', 'lectura', 'lento', 'lentitud', 'limitación',
        'limpia', 'línea', 'líneas', 'llama', 'llamada', 'llamadas', 'llamar', 'llega', 'llegado',
        'llegar', 'local', 'luces', 'luego', 'mantiene', 'manual', 'masiva', 'masivo', 'mayor',
        'medición', 'mejora', 'mejorar', 'menciona', 'mencionar', 'mensaje', 'mensajes', 'metros',
        'mientras', 'mínimo', 'mismo', 'módem', 'modems', 'momento', 'monitoreo', 'motivo',
        'móviles', 'muestra', 'navegación', 'navegar', 'necesario', 'ninguna', 'ninguno', 'nivel',
        'niveles', 'noches', 'nombre', 'normal', 'normalidad', 'notifica', 'nuevamente', 'nuevo',
        'número', 'números', 'observación', 'obtiene', 'ocurre', 'ofrece', 'online', 'operación',
        'operaciones', 'óptica', 'óptico', 'ópticos', 'óptima', 'óptimo', 'origen', 'oscila',
        'página', 'páginas', 'panel', 'pantalla', 'paquetes', 'parámetro', 'parámetros', 'parece',
        'parte', 'pasos', 'pendiente', 'pérdida', 'pérdidas', 'permite', 'pero', 'persiste',
        'persona', 'personal', 'ping', 'plano', 'plataforma', 'poder', 'poner', 'porque',
        'posible', 'potencia', 'presenta', 'presiona', 'presionarlo', 'presionar', 'problema',
        'problemas', 'procede', 'proceso', 'programa', 'protocolo', 'proveedor', 'provisión',
        'provisionado', 'prueba', 'pruebas', 'puede', 'puerto', 'puertos', 'punto', 'puntos',
        'quiere', 'rango', 'rangos', 'rápido', 'realiza', 'realizado', 'realizados', 'realizar',
        'realizó', 'reabrir', 'reabre', 'rebate', 'recepción', 'recibe', 'recibir', 'red', 'redes',
        'regresa', 'reinicia', 'reiniciado', 'reiniciar', 'reinicio', 'reinicios', 'reinició',
        'remitente', 'remoto', 'repetidor', 'repetidores', 'reporta', 'reporte', 'reportó',
        'reproducción', 'resetea', 'reseteo', 'resolución', 'respecto', 'responde', 'respondió',
        'restablece', 'restablecer', 'restaura', 'retira', 'retirar', 'reubicación', 'reubicar',
        'revisa', 'revisar', 'revisión', 'router', 'routers', 'rutas', 'saturación', 'sección',
        'seguimiento', 'según', 'segundo', 'señal', 'señales', 'separa', 'separadas', 'separar',
        'servicio', 'servicios', 'sesión', 'siempre', 'siente', 'siguiente', 'sistema', 'sistemas',
        'sobre', 'solicita', 'solicitar', 'solicitó', 'solución', 'soluciona', 'solucionó',
        'soporte', 'status', 'subida', 'sugiere', 'suspendido', 'suspensión', 'también', 'tarde',
        'tarjeta', 'tarjetas', 'técnica', 'técnicas', 'técnico', 'técnicos', 'teléfono',
        'teléfonos', 'telefonía', 'telefónico', 'temperatura', 'temporal', 'tendrá', 'terceros',
        'termina', 'tiempo', 'tiene', 'tienen', 'titularidad', 'todos', 'toma', 'tomacorriente',
        'tráfico', 'transmisión', 'traslado', 'trata', 'través', 'ubicado', 'ubicación', 'último',
        'unifica', 'unifican', 'unificar', 'usuario', 'valida', 'validación', 'validar', 'validó',
        'valor', 'valores', 'variación', 'varias', 'varios', 'veces', 'velocidad', 'verifica',
        'verificación', 'verificar', 'verificó', 'video', 'videollamadas', 'videojuegos', 'visita',
        'visualiza', 'vuelve', 'zonas'
    ];

    // Estado del vocabulario indexado por longitud para búsqueda O(1) de buckets
    let vocabSet = new Set();
    let vocabByLen = new Map();
    let vocabInitialized = false;

    function addWordToVocab(word) {
        if (!word) return;
        const clean = word.toLowerCase().trim();
        if (clean.length < 5 || !/^[a-záéíóúüñ]+$/.test(clean)) return;
        if (vocabSet.has(clean)) return;
        vocabSet.add(clean);
        const len = clean.length;
        if (!vocabByLen.has(len)) vocabByLen.set(len, []);
        vocabByLen.get(len).push(clean);
    }

    function ensureVocabInitialized() {
        if (vocabInitialized) return;
        vocabInitialized = true;

        BASE_VOCAB.forEach(addWordToVocab);

        // Enriquecer dinámicamente con el corpus de BO_DATASET (si está cargado)
        if (typeof BO_DATASET !== 'undefined') {
            const sources = [];
            if (BO_DATASET.problemsByService) {
                Object.values(BO_DATASET.problemsByService).forEach(arr => {
                    if (Array.isArray(arr)) sources.push(...arr);
                });
            }
            if (BO_DATASET.predictiveCorpus) {
                Object.values(BO_DATASET.predictiveCorpus).forEach(arr => {
                    if (Array.isArray(arr)) sources.push(...arr);
                });
            }

            // Extraer palabras frecuentes (>= 2 apariciones) evitando versiones sin tilde si ya existe la tildada
            const tempFreq = new Map();
            sources.forEach(line => {
                const matches = (line || '').match(/[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]{6,}/g) || [];
                matches.forEach(w => {
                    const low = w.toLowerCase();
                    tempFreq.set(low, (tempFreq.get(low) || 0) + 1);
                });
            });

            const accentedForms = new Set();
            tempFreq.forEach((_, w) => {
                if (/[áéíóú]/.test(w)) {
                    accentedForms.add(w.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
                }
            });

            tempFreq.forEach((count, w) => {
                if (count < 2) return;
                // Si existe versión con tilde en BASE_VOCAB o en el corpus, no meter la versión sin tilde
                const plain = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                if (w === plain && accentedForms.has(plain)) return;
                addWordToVocab(w);
            });
        }
    }

    /**
     * Comprueba si dos palabras están a distancia Damerau-Levenshtein <= 1
     * (1 sustitución, 1 inserción, 1 eliminación o 1 transposición de adyacentes).
     */
    function isDistanceOne(a, b) {
        const la = a.length;
        const lb = b.length;
        if (Math.abs(la - lb) > 1) return false;

        if (la === lb) {
            let diffs = [];
            for (let i = 0; i < la; i++) {
                if (a[i] !== b[i]) {
                    diffs.push(i);
                    if (diffs.length > 2) return false;
                }
            }
            if (diffs.length === 1) return true;
            if (diffs.length === 2) {
                const [i, j] = diffs;
                return j === i + 1 && a[i] === b[j] && a[j] === b[i];
            }
            return false;
        }

        // la !== lb (diferencia de 1)
        const shorter = la < lb ? a : b;
        const longer = la < lb ? b : a;
        let i = 0;
        let j = 0;
        let skipped = false;
        while (i < shorter.length && j < longer.length) {
            if (shorter[i] === longer[j]) {
                i++;
                j++;
            } else {
                if (skipped) return false;
                skipped = true;
                j++;
            }
        }
        return true;
    }

    function isTranspositionOne(a, b) {
        if (a.length !== b.length) return false;
        const diffs = [];
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) {
                diffs.push(i);
                if (diffs.length > 2) return false;
            }
        }
        if (diffs.length !== 2) return false;
        const [i, j] = diffs;
        return j === i + 1 && a[i] === b[j] && a[j] === b[i];
    }

    /**
     * Intenta corregir un token desconocido usando el vocabulario del dominio.
     * Solo aplica corrección si hay un ÚNICO candidato válido a distancia 1.
     */
    function fuzzyCorrectWord(token) {
        // Ignorar siglas todo mayúsculas, CamelCase, tokens con dígitos o símbolos
        if (token.length < 5) return token;
        if (/^[A-ZÁÉÍÓÚÜÑ]+$/.test(token)) return token;
        if (/[a-záéíóúüñ][A-ZÁÉÍÓÚÜÑ]/.test(token)) return token;
        if (!/^[A-Za-záéíóúüñÁÉÍÓÚÜÑ]+$/.test(token)) return token;

        ensureVocabInitialized();

        const low = token.toLowerCase();
        if (vocabSet.has(low)) return token;

        // Para palabras de 5 letras solo permitimos transposición adyacente (ej. ahce -> hace)
        const candidates = [];
        if (low.length === 5) {
            const list = vocabByLen.get(5) || [];
            for (let i = 0; i < list.length; i++) {
                if (isTranspositionOne(low, list[i])) {
                    candidates.push(list[i]);
                    if (candidates.length > 1) return token;
                }
            }
        } else {
            // Longitud >= 6: buscar en buckets [len-1, len, len+1]
            for (let l = low.length - 1; l <= low.length + 1; l++) {
                const list = vocabByLen.get(l);
                if (!list) continue;
                for (let i = 0; i < list.length; i++) {
                    if (isDistanceOne(low, list[i])) {
                        candidates.push(list[i]);
                        if (candidates.length > 1) return token; // ambiguo -> no adivinar
                    }
                }
            }
        }

        if (candidates.length !== 1) return token;

        const match = candidates[0];
        // Preservar capitalización inicial
        if (token[0] === token[0].toUpperCase() && token[0] !== token[0].toLowerCase()) {
            return match.charAt(0).toUpperCase() + match.slice(1);
        }
        return match;
    }

    // ==========================================================================
    // MOTOR DE AUTOCORRECCIÓN ORTOGRÁFICA & ABREVIATURAS TELECOM (Ámbito Global)
    // ==========================================================================
    function autoCorrectText(text, preserveTrailingSpaces = true) {
        if (!text) return '';

        // Capturar espacios o saltos de línea al final para preservarlos intactos durante el tipeo
        const trailingMatch = text.match(/\s*$/);
        const trailingWhitespace = preserveTrailingSpaces && trailingMatch ? trailingMatch[0] : '';

        let cleaned = text;

        // 1. Normalización de espacios y comas múltiples
        cleaned = cleaned.replace(/\s+,/g, ','); // Quitar espacios antes de la coma
        cleaned = cleaned.replace(/,([^\s,])/g, ', $1'); // Asegurar espacio tras la coma si le sigue un texto
        cleaned = cleaned.replace(/,{2,}/g, ','); // Limpiar comas duplicadas

        const corrections = [
            // Verbos y combinaciones contextuales comunes
            { regex: /\b(se reinicio)\b/gi, replacement: 'se reinició' },
            { regex: /\b(se cambio)\b/gi, replacement: 'se cambió' },
            { regex: /\b(se realizo)\b/gi, replacement: 'se realizó' },
            { regex: /\b(se valido)\b/gi, replacement: 'se validó' },
            { regex: /\b(se efectuo)\b/gi, replacement: 'se efectuó' },
            { regex: /\b(se configuro)\b/gi, replacement: 'se configuró' },
            { regex: /\b(se verifico)\b/gi, replacement: 'se verificó' },
            { regex: /\b(se apago)\b/gi, replacement: 'se apagó' },
            { regex: /\b(se encendio)\b/gi, replacement: 'se encendió' },
            { regex: /\b(se derivo)\b/gi, replacement: 'se derivó' },
            { regex: /\b(se conecto)\b/gi, replacement: 'se conectó' },
            { regex: /\b(se desconecto)\b/gi, replacement: 'se desconectó' },

            // Verbos comunes de atención en pasado (3ra persona singular con tilde)
            { regex: /\b(educo)\b/gi, replacement: 'educó' },
            { regex: /\b(informo)\b/gi, replacement: 'informó' },
            { regex: /\b(valido)\b/gi, replacement: 'validó' },
            { regex: /\b(realizo)\b/gi, replacement: 'realizó' },
            { regex: /\b(coordino)\b/gi, replacement: 'coordinó' },
            { regex: /\b(genero)\b/gi, replacement: 'generó' },
            { regex: /\b(soluciono)\b/gi, replacement: 'solucionó' },
            { regex: /\b(indico)\b/gi, replacement: 'indicó' },
            { regex: /\b(atendio)\b/gi, replacement: 'atendió' },
            { regex: /\b(comunico)\b/gi, replacement: 'comunicó' },
            { regex: /\b(confirmo)\b/gi, replacement: 'confirmó' },
            { regex: /\b(cancelo)\b/gi, replacement: 'canceló' },
            { regex: /\b(reporto)\b/gi, replacement: 'reportó' },
            { regex: /\b(envio)\b/gi, replacement: 'envió' },
            { regex: /\b(ingreso)\b/gi, replacement: 'ingresó' },
            { regex: /\b(verifico)\b/gi, replacement: 'verificó' },
            { regex: /\b(conecto)\b/gi, replacement: 'conectó' },
            { regex: /\b(desconecto)\b/gi, replacement: 'desconectó' },
            { regex: /\b(solicito)\b/gi, replacement: 'solicitó' },
            { regex: /\b(explico)\b/gi, replacement: 'explicó' },
            { regex: /\b(respondio)\b/gi, replacement: 'respondió' },
            { regex: /\b(apago)\b/gi, replacement: 'apagó' },
            { regex: /\b(encendio)\b/gi, replacement: 'encendió' },
            { regex: /\b(derivo)\b/gi, replacement: 'derivó' },
            { regex: /\b(probo)\b/gi, replacement: 'probó' },
            { regex: /\b(configuro)\b/gi, replacement: 'configuró' },

            // Acrónimos estándar en telecomunicaciones y redes
            { regex: /\b(ont|onts)\b/gi, replacement: 'ONT' },
            { regex: /\b(stb|stbs)\b/gi, replacement: 'STB' },
            { regex: /\b(gpon)\b/gi, replacement: 'GPON' },
            { regex: /\b(ftth)\b/gi, replacement: 'FTTH' },
            { regex: /\b(hfc)\b/gi, replacement: 'HFC' },
            { regex: /\b(cpe|cpes)\b/gi, replacement: 'CPE' },
            { regex: /\b(snr)\b/gi, replacement: 'SNR' },
            { regex: /\b(dns)\b/gi, replacement: 'DNS' },
            { regex: /\b(dhcp)\b/gi, replacement: 'DHCP' },
            { regex: /\b(sot)\b/gi, replacement: 'SOT' },
            { regex: /\b(ip|ips)\b/gi, replacement: 'IP' },
            { regex: /\b(mac)\b/gi, replacement: 'MAC' },
            { regex: /\b(tx)\b/gi, replacement: 'TX' },
            { regex: /\b(rx)\b/gi, replacement: 'RX' },
            { regex: /\b(dbm)\b/gi, replacement: 'dBm' },
            { regex: /\b(ssid)\b/gi, replacement: 'SSID' },
            { regex: /\b(wan)\b/gi, replacement: 'WAN' },
            { regex: /\b(lan)\b/gi, replacement: 'LAN' },
            { regex: /\b(catv)\b/gi, replacement: 'CATV' },
            { regex: /\b(iptv)\b/gi, replacement: 'IPTV' },
            { regex: /\b(voip)\b/gi, replacement: 'VoIP' },
            { regex: /\b(skyway)\b/gi, replacement: 'Skyway' },
            { regex: /\b(youbora)\b/gi, replacement: 'Youbora' },

            // Errores tipográficos por tipeo veloz y palabras técnicas
            { regex: /\b(deconectar|desconectar)\b/gi, replacement: 'desconectar' },
            { regex: /\b(deconecta|desconecta)\b/gi, replacement: 'desconecta' },
            { regex: /\b(deconectado|desconectado)\b/gi, replacement: 'desconectado' },
            { regex: /\b(nches|nche)\b/gi, replacement: 'noches' },
            { regex: /\b(ruter|rotuer)\b/gi, replacement: 'router' },
            { regex: /\b(modem|modems)\b/gi, replacement: 'módem' },
            { regex: /\b(cabledo|cablado|cabliado)\b/gi, replacement: 'cableado' },
            { regex: /\b(servcio|servico|servisios)\b/gi, replacement: 'servicio' },
            { regex: /\b(coneccion|conexiion|conecion)\b/gi, replacement: 'conexión' },
            { regex: /\b(conexion)\b/gi, replacement: 'conexión' },
            { regex: /\b(instalacion)\b/gi, replacement: 'instalación' },
            { regex: /\b(verificacion)\b/gi, replacement: 'verificación' },
            { regex: /\b(atencion)\b/gi, replacement: 'atención' },
            { regex: /\b(operacion)\b/gi, replacement: 'operación' },
            { regex: /\b(dia)\b/gi, replacement: 'día' },
            { regex: /\b(dias)\b/gi, replacement: 'días' },
            { regex: /\b(tecnico)\b/gi, replacement: 'técnico' },
            { regex: /\b(tecnicos)\b/gi, replacement: 'técnicos' },
            { regex: /\b(tecnica)\b/gi, replacement: 'técnica' },
            { regex: /\b(tecnicas)\b/gi, replacement: 'técnicas' },
            { regex: /\b(parametros)\b/gi, replacement: 'parámetros' },
            { regex: /\b(informacion)\b/gi, replacement: 'información' },
            { regex: /\b(comunicacion)\b/gi, replacement: 'comunicación' },
            { regex: /\b(numero)\b/gi, replacement: 'número' },
            { regex: /\b(numeros)\b/gi, replacement: 'números' },
            { regex: /\b(senial|senales)\b/gi, replacement: 'señal' },
            { regex: /\b(solucion)\b/gi, replacement: 'solución' },
            { regex: /\b(revision)\b/gi, replacement: 'revisión' },
            { regex: /\b(configuracion)\b/gi, replacement: 'configuración' },
            { regex: /\b(provision)\b/gi, replacement: 'provisión' },
            { regex: /\b(validacion)\b/gi, replacement: 'validación' },
            { regex: /\b(intermitencia)\b/gi, replacement: 'intermitencia' },
            { regex: /\b(degradacion)\b/gi, replacement: 'degradación' },
            { regex: /\b(perdida|perdidas)\b/gi, replacement: 'pérdida' },
            { regex: /\b(caida|caidas)\b/gi, replacement: 'caída' },
            { regex: /\b(atenuacion)\b/gi, replacement: 'atenuación' },
            { regex: /\b(telefonia)\b/gi, replacement: 'telefonía' },
            { regex: /\b(telefono)\b/gi, replacement: 'teléfono' },
            { regex: /\b(telefonos)\b/gi, replacement: 'teléfonos' },
            { regex: /\b(navegacion)\b/gi, replacement: 'navegación' },
            { regex: /\b(transmision)\b/gi, replacement: 'transmisión' },
            { regex: /\b(recepcion)\b/gi, replacement: 'recepción' },
            { regex: /\b(tambien)\b/gi, replacement: 'también' },
            { regex: /\b(despues)\b/gi, replacement: 'después' },
            { regex: /\b(optimo)\b/gi, replacement: 'óptimo' },
            { regex: /\b(optima)\b/gi, replacement: 'óptima' },
            { regex: /\b(exito)\b/gi, replacement: 'éxito' },
            { regex: /\b(averia)\b/gi, replacement: 'avería' },
            { regex: /\b(averias)\b/gi, replacement: 'averías' },
            { regex: /\b(codigo)\b/gi, replacement: 'código' },
            { regex: /\b(codigos)\b/gi, replacement: 'códigos' },
            { regex: /\b(pagina)\b/gi, replacement: 'página' },
            { regex: /\b(paginas)\b/gi, replacement: 'páginas' },
            { regex: /\b(envia)\b/gi, replacement: 'envía' },
            { regex: /\b(devolucion)\b/gi, replacement: 'devolución' },
            { regex: /\b(resolucion)\b/gi, replacement: 'resolución' },
            { regex: /\b(ejecucion)\b/gi, replacement: 'ejecución' },
            { regex: /\b(trafico)\b/gi, replacement: 'tráfico' },
            { regex: /\b(fabrica)\b/gi, replacement: 'fábrica' },
            { regex: /\b(camara)\b/gi, replacement: 'cámara' },
            { regex: /\b(camaras)\b/gi, replacement: 'cámaras' },
            { regex: /\b(boton)\b/gi, replacement: 'botón' },
            { regex: /\b(electrica)\b/gi, replacement: 'eléctrica' },
            { regex: /\b(electrico)\b/gi, replacement: 'eléctrico' },
            { regex: /\b(energia)\b/gi, replacement: 'energía' },
            { regex: /\b(reubicacion)\b/gi, replacement: 'reubicación' },
            { regex: /\b(habitacion)\b/gi, replacement: 'habitación' },
            { regex: /\b(ubicacion)\b/gi, replacement: 'ubicación' },
            { regex: /\b(actualizacion)\b/gi, replacement: 'actualización' },
            { regex: /\b(suspension)\b/gi, replacement: 'suspensión' },

            // Typos reales frecuentes en atención
            { regex: /\basesory\b/gi, replacement: 'asesor y' },
            { regex: /\bno uenta\b/gi, replacement: 'no cuenta' },
            { regex: /\ba travez\b/gi, replacement: 'a través' },
            { regex: /\ba llegado\b/gi, replacement: 'ha llegado' },
            { regex: /\bentrara remoto\b/gi, replacement: 'entrar a remoto' },
            { regex: /\baun\b(?=\s+(no|persiste|sigue|espera|sin))/gi, replacement: 'aún' },
            { regex: /\bmas\b(?=\s+(de|tarde|óptimo|optimo|frecuente|bajo|alto))/gi, replacement: 'más' },
            { regex: /\bneuvamente\b/gi, replacement: 'nuevamente' },
            { regex: /\bsepatadas\b/gi, replacement: 'separadas' },
            { regex: /\benceuntra\b/gi, replacement: 'encuentra' },
            { regex: /\bvaldia\b/gi, replacement: 'valida' },
            { regex: /\bmencioanr\b/gi, replacement: 'mencionar' },
            { regex: /\bitermitencia\b/gi, replacement: 'intermitencia' },

            // Abreviaturas y errores comunes de asesores
            { regex: /\b(cli|clie)\b/gi, replacement: 'cliente' },
            { regex: /\b(serv|srv)\b/gi, replacement: 'servicio' },
            { regex: /\b(prov)\b/gi, replacement: 'provisión' },
            { regex: /\b(config)\b/gi, replacement: 'configuración' },
            { regex: /\b(verif)\b/gi, replacement: 'verificación' },
            { regex: /\b(reini)\b/gi, replacement: 'reinicio' },
            { regex: /\b(soluc)\b/gi, replacement: 'solución' },
            { regex: /\b(telef|tlf)\b/gi, replacement: 'teléfono' },
            { regex: /\b(buzon)\b/gi, replacement: 'buzón' },
            { regex: /\b(linea)\b/gi, replacement: 'línea' },
            { regex: /\b(veloc|velocid)\b/gi, replacement: 'velocidad' },
            { regex: /\b(descon)\b/gi, replacement: 'desconectado' },
            { regex: /\b(conect)\b/gi, replacement: 'conectado' },
            { regex: /\b(cablead)\b/gi, replacement: 'cableado' },
            { regex: /\b(equip|eq)\b/gi, replacement: 'equipo' },
            { regex: /\b(nocontesta)\b/gi, replacement: 'no contesta' },
            { regex: /\b(wsp|wa|wha)\b/gi, replacement: 'WhatsApp' },
            { regex: /\b(msj|msg)\b/gi, replacement: 'mensaje' },

            // Nombres de herramientas y plataformas
            { regex: /\b(incognito|incog)\b/gi, replacement: 'Incógnito' },
            { regex: /\b(schaman)\b/gi, replacement: 'Schaman' },
            { regex: /\b(plume)\b/gi, replacement: 'Plume' },
            { regex: /\b(tr069|tr69)\b/gi, replacement: 'TR69' },
            { regex: /\b(hygeia)\b/gi, replacement: 'Hygeia' },
            { regex: /\b(tracer)\b/gi, replacement: 'Tracer' },
            { regex: /\b(remedy)\b/gi, replacement: 'Remedy' },
            { regex: /\b(siac)\b/gi, replacement: 'SIAC' },
            { regex: /\b(sga)\b/gi, replacement: 'SGA' },
            { regex: /\b(skyway)\b/gi, replacement: 'Skyway' },
            { regex: /\b(youbora)\b/gi, replacement: 'Youbora' },
            { regex: /\b(cbio)\b/gi, replacement: 'CBIO' },
            { regex: /\b(ims)\b/gi, replacement: 'IMS' },
            { regex: /\b(live\s*chat|livechat)\b/gi, replacement: 'LiveChat' },
            { regex: /\b(autoselect)\b/gi, replacement: 'AutoSelect' },

            // Errores tipográficos adicionales
            { regex: /\b(targeta|targetas)\b/gi, replacement: 'tarjeta' },
            { regex: /\b(inhalambrico|inhalambricos|inhalambrica|inhalambricas|inalambrico|inalambricos|inalambrica|inalambricas)\b/gi, replacement: 'inalámbrico' },
            { regex: /\b(inhalambricamente|inalambricamente)\b/gi, replacement: 'inalámbricamente' },
            { regex: /\b(presioanrlo|presionarllo)\b/gi, replacement: 'presionarlo' },
            { regex: /\b(disponiblidad|diosponibilidad|diosponiblidad)\b/gi, replacement: 'disponibilidad' },
            { regex: /\b(acttiva)\b/gi, replacement: 'activa' },
            { regex: /\b(reealiza)\b/gi, replacement: 'realiza' },
            { regex: /\b(opticos)\b/gi, replacement: 'ópticos' },
            { regex: /\b(optico)\b/gi, replacement: 'óptico' },
            { regex: /\b(optica|opticas)\b/gi, replacement: 'óptica' }
        ];

        corrections.forEach(c => {
            cleaned = cleaned.replace(c.regex, c.replacement);
        });

        // 2. Motor fuzzy inteligente (solo palabras completadas, respetando palabra en curso si preserveTrailingSpaces=true)
        const endsWithDelimiter = /[\s,.;:!?)]$/.test(cleaned);
        cleaned = cleaned.replace(/[A-Za-záéíóúüñÁÉÍÓÚÜÑ]+/g, (word, offset, fullStr) => {
            // Si está al final del texto sin delimitador mientras el usuario sigue escribiendo, no tocarla
            const isAtVeryEnd = (offset + word.length) === fullStr.length;
            if (preserveTrailingSpaces && isAtVeryEnd && !endsWithDelimiter) {
                return word;
            }
            // No tocar si forma parte de un código/URL/email (ej. @dominio, model-1, file.com)
            const prevChar = offset > 0 ? fullStr[offset - 1] : '';
            const nextChar = (offset + word.length) < fullStr.length ? fullStr[offset + word.length] : '';
            if (/[@\d.\-_\/]/.test(prevChar) || /[@\d.\-_\/]/.test(nextChar)) {
                return word;
            }
            return fuzzyCorrectWord(word);
        });

        // 3. Asegurar mayúscula inicial en cada línea y tras viñetas (- , * , 1. ) o comas / punto y coma
        cleaned = cleaned.split('\n').map(line => {
            if (!line) return '';

            // Capitalizar tras viñetas reales (- , * , • , 1. , 1) ) o inicio de línea
            let res = line.replace(/^(\s*[-*•]\s*|\s*\d+[\.\)\]]\s+|\s*\d+\s*[-–]\s+)([a-záéíóúñ])/i, (m, prefix, char) => prefix + char.toUpperCase())
                .replace(/^(\s*)([a-záéíóúñ])/i, (m, prefix, char) => prefix + char.toUpperCase());

            // Capitalizar la primera letra después de cada coma o punto y coma seguido de espacio
            res = res.replace(/(,\s*)([a-záéíóúñ])/g, (m, sep, char) => sep + char.toUpperCase());
            res = res.replace(/(;\s*)([a-záéíóúñ])/g, (m, sep, char) => sep + char.toUpperCase());

            return res;
        }).join('\n');

        if (preserveTrailingSpaces && trailingWhitespace && !cleaned.endsWith(trailingWhitespace)) {
            cleaned = cleaned.replace(/\s*$/, '') + trailingWhitespace;
        }

        return cleaned;
    }

    window.autoCorrectText = autoCorrectText;
    window.BO_MODULES.autocorrect = {
        autoCorrectText,
        init(state, elements) {
            ensureVocabInitialized();
        }
    };
})();
