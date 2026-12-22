package com.mantix.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.mantix.domain.EstadoIncidencia;
import com.mantix.domain.Incidencia;
import com.mantix.domain.Prioridad;

public interface IncidenciaRepository extends JpaRepository<Incidencia, Long> {

	boolean existsByEquipoIdAndEstadoIn(Long equipoId, Collection<EstadoIncidencia> estados);

	boolean existsByEquipoIdAndPrioridadAndEstadoIn(Long equipoId, Prioridad prioridad,
			Collection<EstadoIncidencia> estados);

	@EntityGraph(attributePaths = { "equipo", "reportadaPor" })
	@Query("""
			select i from Incidencia i
			where (:estado is null or i.estado = :estado)
			  and (:prioridad is null or i.prioridad = :prioridad)
			  and (:equipoId is null or i.equipo.id = :equipoId)
			""")
	Page<Incidencia> buscar(EstadoIncidencia estado, Prioridad prioridad, Long equipoId, Pageable paginacion);

	// Equipos con más incidencias, sin contar las de un estado (las descartadas). El límite llega como
	// Pageable de la primera página; el orden va en la propia consulta.
	@Query("""
			select new com.mantix.repository.RecuentoEquipo(e.id, e.codigo, e.nombre, count(i))
			from Incidencia i join i.equipo e
			where i.estado <> :excluida
			group by e.id, e.codigo, e.nombre
			order by count(i) desc, e.codigo
			""")
	List<RecuentoEquipo> equiposConMasIncidencias(EstadoIncidencia excluida, Pageable limite);

		// Prioridad y fechas de las incidencias que están en un estado (CERRADA), para medir cuánto tardaron.
	@Query("""
			select new com.mantix.repository.IncidenciaCerrada(i.prioridad, i.fechaApertura, i.fechaCierre)
			from Incidencia i
			where i.estado = :estado
			""")
	List<IncidenciaCerrada> tiemposDeResolucion(EstadoIncidencia estado);

	@Override
	@EntityGraph(attributePaths = { "equipo", "reportadaPor" })
	Optional<Incidencia> findById(Long id);

}