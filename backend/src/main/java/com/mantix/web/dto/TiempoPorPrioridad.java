package com.mantix.web.dto;

import com.mantix.domain.Prioridad;

public record TiempoPorPrioridad(Prioridad prioridad, long cerradas, Double mediaHoras) {
    
}
