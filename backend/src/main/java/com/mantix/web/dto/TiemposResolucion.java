package com.mantix.web.dto;

import java.util.List;

public record TiemposResolucion(long cerradas, Double mediaHoras, List<TiempoPorPrioridad> porPrioridad) {
    
}
