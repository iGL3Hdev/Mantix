package com.mantix.web;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.mantix.domain.EstadoIncidencia;
import com.mantix.repository.IncidenciaRepository;
import com.mantix.web.dto.EquipoConIncidencias;
import com.mantix.web.dto.ResumenEquipo;

import java.time.Duration;
import java.util.Collection;

import com.mantix.domain.Prioridad;
import com.mantix.repository.IncidenciaCerrada;
import com.mantix.web.dto.TiempoPorPrioridad;
import com.mantix.web.dto.TiemposResolucion;

@RestController
@RequestMapping("/api/indicadores")
public class IndicadorController {

	private static final int LIMITE_MAXIMO = 20;

	// El orden en que se devuelven las prioridades: de más a menos grave.
	private static final List<Prioridad> PRIORIDADES = List.of(Prioridad.CRITICA, Prioridad.ALTA, Prioridad.MEDIA,
			Prioridad.BAJA);

	private final IncidenciaRepository incidencias;

	public IndicadorController(IncidenciaRepository incidencias) {
		this.incidencias = incidencias;
	}

	@GetMapping("/equipos-con-mas-incidencias")
	public List<EquipoConIncidencias> equiposConMasIncidencias(@RequestParam(defaultValue = "5") int limite) {
		if (limite < 1 || limite > LIMITE_MAXIMO) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"El límite debe estar entre 1 y " + LIMITE_MAXIMO + ".");
		}
		return incidencias.equiposConMasIncidencias(EstadoIncidencia.DESCARTADA, PageRequest.of(0, limite)).stream()
				.map(r -> new EquipoConIncidencias(new ResumenEquipo(r.id(), r.codigo(), r.nombre()), r.incidencias()))
				.toList();
	}

		@GetMapping("/tiempos-resolucion")
	public TiemposResolucion tiemposResolucion() {
		List<IncidenciaCerrada> cerradas = incidencias.tiemposDeResolucion(EstadoIncidencia.CERRADA);
		List<TiempoPorPrioridad> porPrioridad = PRIORIDADES.stream().map(prioridad -> {
			List<IncidenciaCerrada> deEsaPrioridad = cerradas.stream().filter(c -> c.prioridad() == prioridad)
					.toList();
			return new TiempoPorPrioridad(prioridad, deEsaPrioridad.size(), mediaHoras(deEsaPrioridad));
		}).toList();
		return new TiemposResolucion(cerradas.size(), mediaHoras(cerradas), porPrioridad);
	}

	// Media de (cierre − apertura) en horas, con un decimal; null si no hay ninguna.
	private static Double mediaHoras(Collection<IncidenciaCerrada> incidencias) {
		if (incidencias.isEmpty()) {
			return null;
		}
		double segundos = incidencias.stream()
				.mapToLong(i -> Duration.between(i.fechaApertura(), i.fechaCierre()).getSeconds()).average()
				.orElse(0);
		return Math.round(segundos / 3600 * 10) / 10.0;
	}
}