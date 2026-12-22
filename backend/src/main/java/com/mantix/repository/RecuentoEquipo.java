package com.mantix.repository;

// Resultado de la consulta de equipos con más incidencias: el equipo y su número de incidencias.
public record RecuentoEquipo(Long id, String codigo, String nombre, Long incidencias) {
    
}
