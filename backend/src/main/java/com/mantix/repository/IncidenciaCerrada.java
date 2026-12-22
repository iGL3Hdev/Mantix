package com.mantix.repository;

import java.time.Instant;

import com.mantix.domain.Prioridad;

// Lo mínimo de una incidencia cerrada para calcular cuánto tardó en resolverse.
public record IncidenciaCerrada(Prioridad prioridad, Instant fechaApertura, Instant fechaCierre) {

    
}
