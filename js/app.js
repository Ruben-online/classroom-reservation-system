/* ==========================================================
   PARTE 3 - Interactividad, eventos y estado con JavaScript
   Sistema de Reservación de Aulas
   ========================================================== */

/* ----------------------------------------------------------
   1. ESTADO DE LA APLICACIÓN (fuente de verdad)
   ----------------------------------------------------------
   Toda la información que puede cambiar vive aquí, en
   variables de JavaScript. El DOM solo se actualiza a partir
   de este objeto; nunca se usa el DOM para "leer" el estado.
------------------------------------------------------------- */
const state = {
    classrooms: [],      // { id, nombre, capacidad, tipo, estado }
    reservations: [],     // { aula, fecha, hora }
    selectedClassroomId: null,
};

/* ----------------------------------------------------------
   2. INICIALIZACIÓN
   ----------------------------------------------------------
   Se ejecuta únicamente cuando loadComponents.js confirma
   (mediante el evento "componentsLoaded") que todos los
   componentes ya fueron inyectados en el DOM.
------------------------------------------------------------- */
document.addEventListener("componentsLoaded", () => {
    initStateFromDOM();
    renderDashboard();
    setupClassroomInteractions();
    setupNavInteractions();
    setupReservationForm();
    renderReservationsTable();
    setupHeaderScrollBehavior();
});

/* ----------------------------------------------------------
   3. CARGA INICIAL DEL ESTADO A PARTIR DEL HTML EXISTENTE
   ----------------------------------------------------------
   Ejemplo de uso de querySelectorAll + lectura de atributos
   data-*. Esto solo ocurre UNA VEZ, al arrancar la app; de
   ahí en adelante el estado manda y el DOM solo refleja.
------------------------------------------------------------- */
function initStateFromDOM() {
    const classroomCards = document.querySelectorAll(".classroom");

    classroomCards.forEach((card) => {
        state.classrooms.push({
            id: card.dataset.id,
            nombre: card.querySelector("h3").textContent.trim(),
            capacidad: card.dataset.capacidad,
            tipo: card.dataset.tipo,
            estado: card.dataset.estado, // "disponible" | "ocupada"
        });
    });

    // Reserva de ejemplo que ya venía escrita en la Parte 1
    state.reservations.push({
        aula: "Aula A-101",
        fecha: "20/07/2026",
        hora: "08:00 - 10:00",
    });
}

/* ----------------------------------------------------------
   4. DASHBOARD (renderizado a partir del estado)
   ----------------------------------------------------------
   Uso de getElementById + modificación de textContent.
------------------------------------------------------------- */
function renderDashboard() {
    const disponibles = state.classrooms.filter(
        (c) => c.estado === "disponible"
    ).length;

    document.getElementById("count-available").textContent = disponibles;
    document.getElementById("count-active").textContent =
        state.reservations.length;
}

/* ----------------------------------------------------------
   5. INTERACCIÓN CON LAS AULAS (click + clases CSS)
   ----------------------------------------------------------
   - querySelectorAll para recorrer todas las tarjetas
   - listener de "click" en cada una
   - agregar/quitar clases para reflejar selección
   - modificar el <select> del formulario según el aula clicada
------------------------------------------------------------- */
function setupClassroomInteractions() {
    const classroomCards = document.querySelectorAll(".classroom");

    classroomCards.forEach((card) => {
        card.addEventListener("click", () => {
            const id = card.dataset.id;
            const classroom = state.classrooms.find((c) => c.id === id);

            if (classroom.estado === "ocupada") {
                showFormMessage(
                    `El aula ${classroom.nombre} está ocupada y no puede seleccionarse.`,
                    "error"
                );
                return;
            }

            // Actualiza el estado
            state.selectedClassroomId = id;

            // Quita la clase "selected" de todas las tarjetas
            classroomCards.forEach((c) => c.classList.remove("selected"));
            // La agrega solo a la tarjeta clicada
            card.classList.add("selected");

            // Refleja la selección en el formulario de reserva
            const select = document.getElementById("classroom");
            select.value = id;

            // Lleva al usuario a la sección de reserva
            document
                .getElementById("reservation")
                .scrollIntoView({ behavior: "smooth" });
        });
    });
}

/* ----------------------------------------------------------
   6. NAVEGACIÓN (click + preventDefault + clase activa)
------------------------------------------------------------- */
function setupNavInteractions() {
    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            const targetId = link.getAttribute("href");

            // Solo controlamos el scroll manualmente si el enlace
            // apunta a una sección real (evitamos el "#" vacío de
            // Administración, que no existe todavía).
            if (targetId.length > 1) {
                event.preventDefault();

                const targetSection = document.querySelector(targetId);
                if (targetSection) {
                    targetSection.scrollIntoView({ behavior: "smooth" });
                }
            }

            // Marca visualmente el enlace activo
            navLinks.forEach((l) => l.classList.remove("active"));
            link.classList.add("active");
        });
    });
}

/* ----------------------------------------------------------
   7. FORMULARIO DE RESERVA
   ----------------------------------------------------------
   - evento "input" para validar la fecha en tiempo real
   - evento "submit" con preventDefault
   - actualización de estado + re-render de tabla, dashboard
     y tarjeta del aula reservada
------------------------------------------------------------- */
function setupReservationForm() {
    const form = document.getElementById("reservation-form");
    const dateInput = document.getElementById("date");
    const dateError = document.getElementById("date-error");
    const timeStartInput = document.getElementById("time-start");
    const timeEndInput = document.getElementById("time-end");
    const timeError = document.getElementById("time-error");

    // --- Evento "input": valida la fecha mientras el usuario la cambia ---
    dateInput.addEventListener("input", () => {
        const hoy = new Date().toISOString().split("T")[0];

        if (dateInput.value && dateInput.value < hoy) {
            dateError.classList.remove("oculto");
        } else {
            dateError.classList.add("oculto");
        }
    });

    // --- Evento "input": valida que la hora de fin sea posterior al inicio ---
    const validarHoras = () => {
        if (
            timeStartInput.value &&
            timeEndInput.value &&
            timeEndInput.value <= timeStartInput.value
        ) {
            timeError.classList.remove("oculto");
        } else {
            timeError.classList.add("oculto");
        }
    };

    timeStartInput.addEventListener("input", validarHoras);
    timeEndInput.addEventListener("input", validarHoras);

    // --- Evento "submit": crea la reserva ---
    form.addEventListener("submit", (event) => {
        event.preventDefault(); // evita que la página se recargue

        const select = document.getElementById("classroom");

        const aulaId = select.value;
        const fecha = dateInput.value;
        const horaInicio = timeStartInput.value;
        const horaFin = timeEndInput.value;

        // Validación básica
        if (!aulaId || !fecha || !horaInicio || !horaFin) {
            showFormMessage(
                "Completa aula, fecha, hora de inicio y hora de fin antes de reservar.",
                "error"
            );
            return;
        }

        const hoy = new Date().toISOString().split("T")[0];
        if (fecha < hoy) {
            showFormMessage("No puedes reservar en una fecha pasada.", "error");
            return;
        }

        if (horaFin <= horaInicio) {
            showFormMessage("La hora de fin debe ser posterior a la hora de inicio.", "error");
            return;
        }

        const classroom = state.classrooms.find((c) => c.id === aulaId);

        if (classroom.estado === "ocupada") {
            showFormMessage(`${classroom.nombre} ya está ocupada.`, "error");
            return;
        }

        // 1) Actualiza el estado: nueva reserva
        state.reservations.push({
            aula: classroom.nombre,
            fecha: formatDate(fecha),
            hora: `${horaInicio} - ${horaFin}`,
        });

        // 2) Actualiza el estado: el aula pasa a "ocupada"
        classroom.estado = "ocupada";
        state.selectedClassroomId = null;

        // 3) Vuelve a pintar todo lo que depende del estado
        renderReservationsTable();
        renderDashboard();
        updateClassroomCard(classroom);

        // 4) Feedback visual + reset del formulario
        showFormMessage(
            `Reserva creada: ${classroom.nombre} el ${formatDate(fecha)} de ${horaInicio} a ${horaFin}.`,
            "exito"
        );
        form.reset();
        timeError.classList.add("oculto");
        document
            .querySelectorAll(".classroom")
            .forEach((c) => c.classList.remove("selected"));
    });
}

/* ----------------------------------------------------------
   8. RENDER DE "MIS RESERVAS" A PARTIR DEL ESTADO
------------------------------------------------------------- */
function renderReservationsTable() {
    const body = document.getElementById("reservations-body");

    // Limpia el contenido actual y lo reconstruye desde el estado
    body.innerHTML = "";

    state.reservations.forEach((reserva) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${reserva.aula}</td>
            <td>${reserva.fecha}</td>
            <td>${reserva.hora}</td>
        `;
        body.appendChild(row);
    });
}

/* ----------------------------------------------------------
   9. ACTUALIZA VISUALMENTE UNA TARJETA DE AULA
   ----------------------------------------------------------
   Uso de getElementById + modificación de clases y texto.
------------------------------------------------------------- */
function updateClassroomCard(classroom) {
    const card = document.getElementById(`classroom-${classroom.id}`);
    const estadoTexto = card.querySelector(".estado-texto");

    card.dataset.estado = classroom.estado;

    if (classroom.estado === "ocupada") {
        card.classList.add("ocupada");
        estadoTexto.textContent = "Ocupada";
    } else {
        card.classList.remove("ocupada");
        estadoTexto.textContent = "Disponible";
    }
}

/* ----------------------------------------------------------
   10. MOSTRAR / OCULTAR MENSAJES DEL FORMULARIO
   ----------------------------------------------------------
   Interacción visual: agrega/quita clases para mostrar u
   ocultar un elemento, y lo oculta solo después de un tiempo.
------------------------------------------------------------- */
function showFormMessage(texto, tipo) {
    const message = document.getElementById("form-message");

    message.textContent = texto;
    message.classList.remove("oculto", "exito", "error");
    message.classList.add(tipo);

    // Se oculta automáticamente pasados unos segundos
    setTimeout(() => {
        message.classList.add("oculto");
    }, 4000);
}

/* ----------------------------------------------------------
   12. HEADER QUE SE OCULTA AL HACER SCROLL HACIA ABAJO
   ----------------------------------------------------------
   El navbar siempre queda visible (está fijo). El header
   (franja azul) se desliza hacia arriba cuando el usuario
   scrollea hacia abajo y reaparece apenas scrollea un poco
   hacia arriba, o al llegar al inicio de la página.

   Importante: .site-top usa "position: fixed" (no "sticky"),
   así que ocultar el header NO cambia la altura del documento.
   Si cambiara, el navegador dispararía nuevos eventos "scroll"
   por el reflow y el navbar quedaría "temblando" en un loop de
   ocultar/mostrar. Con fixed + transform esto no pasa.
------------------------------------------------------------- */
function setupHeaderScrollBehavior() {
    const siteTop = document.querySelector(".site-top");
    const header = document.querySelector("header");
    const nav = document.querySelector("nav");
    if (!siteTop || !header || !nav) return;

    // Mide las alturas reales (header y nav) y las deja disponibles
    // como variables CSS, para no depender de valores fijos a mano.
    function medirAlturas() {
        const headerHeight = header.offsetHeight;
        const navHeight = nav.offsetHeight;

        document.documentElement.style.setProperty("--header-h", `${headerHeight}px`);
        document.documentElement.style.setProperty("--nav-h", `${navHeight}px`);

        // Reserva ese espacio arriba del contenido para que la
        // barra fija no tape el dashboard al cargar la página.
        document.body.style.paddingTop = `${headerHeight + navHeight}px`;
    }

    medirAlturas();
    window.addEventListener("resize", medirAlturas);

    let lastScrollY = window.scrollY;
    const UMBRAL_ARRIBA = 10; // px: cerca del inicio de la página
    const UMBRAL_OCULTAR = 40; // px: mínimo scroll antes de ocultar
    let ticking = false;

    function evaluarScroll() {
        const currentScrollY = window.scrollY;

        if (currentScrollY <= UMBRAL_ARRIBA) {
            siteTop.classList.remove("header-hidden");
        } else if (
            currentScrollY > lastScrollY &&
            currentScrollY > UMBRAL_OCULTAR
        ) {
            siteTop.classList.add("header-hidden");
        } else if (currentScrollY < lastScrollY) {
            siteTop.classList.remove("header-hidden");
        }

        lastScrollY = currentScrollY;
        ticking = false;
    }

    // requestAnimationFrame evita procesar el mismo scroll varias
    // veces por frame, lo que también ayuda a que no "tiemble".
    window.addEventListener(
        "scroll",
        () => {
            if (!ticking) {
                window.requestAnimationFrame(evaluarScroll);
                ticking = true;
            }
        },
        { passive: true }
    );
}
/* ----------------------------------------------------------
   13. UTILIDAD: convierte "2026-07-28" a "28/07/2026"
------------------------------------------------------------- */
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
}
