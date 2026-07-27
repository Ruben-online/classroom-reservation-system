async function loadComponent(id, path) {

    try {

        const response = await fetch(path);

        if (!response.ok) {
            throw new Error(`No se pudo cargar ${path}`);
        }

        const html = await response.text();

        document.getElementById(id).innerHTML = html;

    } catch (error) {

        console.error(error);

    }

}

document.addEventListener("DOMContentLoaded", async () => {

    await loadComponent("header", "components/header.html");

    await loadComponent("navbar", "components/navbar.html");

    await loadComponent("dashboard", "components/dashboard.html");

    await loadComponent("classrooms", "components/classrooms.html");

    await loadComponent("reservation", "components/reservation.html");

    await loadComponent("my-reservations", "components/my-reservations.html");

    await loadComponent("footer", "components/footer.html");

    // Avisamos al resto de la aplicación que el DOM ya tiene
    // todos los componentes cargados y listos para usarse.
    document.dispatchEvent(new CustomEvent("componentsLoaded"));

});