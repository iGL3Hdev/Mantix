package com.mantix.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;

import java.time.Instant;
import java.time.LocalDate;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mantix.TestcontainersConfiguration;
import com.mantix.domain.Equipo;
import com.mantix.domain.Incidencia;
import com.mantix.domain.Perfil;
import com.mantix.domain.Prioridad;
import com.mantix.domain.Ubicacion;
import com.mantix.domain.Usuario;
import com.mantix.repository.EquipoRepository;
import com.mantix.repository.IncidenciaRepository;
import com.mantix.repository.UbicacionRepository;
import com.mantix.repository.UsuarioRepository;

// Sin @Transactional (igual que los demás tests de controlador): los datos se borran en @AfterEach.
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
public class IndicadorControllerTest {

	private static final Instant LUNES = Instant.parse("2026-10-19T09:00:00Z");

	@Autowired
	private MockMvc mvc;

	@Autowired
	private EquipoRepository equipos;

	@Autowired
	private IncidenciaRepository incidencias;

	@Autowired
	private UbicacionRepository ubicaciones;

	@Autowired
	private UsuarioRepository usuarios;

	private Ubicacion zonaA;
	private Usuario tecnico;

	@BeforeEach
	void preparar() {
		zonaA = ubicaciones.findAll(Sort.by("nombre")).get(0);
		tecnico = usuarios.findAll().stream().filter(u -> u.getPerfil() == Perfil.TECNICO && u.isActivo()).findFirst()
				.get();
	}

	@AfterEach
	void limpiar() {
		incidencias.deleteAll();
		equipos.deleteAll();
	}

	private Equipo equipo(String codigo, String nombre) {
		return equipos.save(new Equipo(codigo, nombre, zonaA, LocalDate.of(2026, 10, 18)));
	}

	private Incidencia incidencia(Equipo equipo, String titulo) {
		return incidencias.save(new Incidencia(equipo, tecnico, titulo, "Descripción de " + titulo, Prioridad.MEDIA,
				LUNES));
	}

	private void incidencias(Equipo equipo, int cuantas) {
		for (int i = 1; i <= cuantas; i++) {
			incidencia(equipo, "Incidencia " + i + " de " + equipo.getCodigo());
		}
	}

	// Una incidencia abierta el lunes y cerrada "horas" horas después.
	private Incidencia cerrada(Equipo equipo, Prioridad prioridad, long horas) {
		Incidencia incidencia = new Incidencia(equipo, tecnico, "Cerrada en " + horas + " h", "Descripción", prioridad,
				LUNES);
		incidencia.cerrar(LUNES.plusSeconds(horas * 3600));
		return incidencias.save(incidencia);
	}

	@Test
	void ordenaLosEquiposPorNumeroDeIncidenciasDeMayorAMenor() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		Equipo compresor = equipo("COM-001", "Compresor");
		Equipo motor = equipo("MOT-001", "Motor");
		incidencias(bomba, 1);
		incidencias(compresor, 3);
		incidencias(motor, 2);

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].equipo.codigo", contains("COM-001", "MOT-001", "BOM-001")))
				.andExpect(jsonPath("$[*].incidencias", contains(3, 2, 1)));
	}

	@Test
	void enCasoDeEmpateDesempataPorCodigo() throws Exception {
		Equipo motor = equipo("MOT-001", "Motor");
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		incidencias(motor, 2);
		incidencias(bomba, 2);

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(jsonPath("$[*].equipo.codigo", contains("BOM-001", "MOT-001")));
	}

	@Test
	void cadaElementoTrazaElEquipoResumidoYElNumeroDeIncidencias() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		incidencias(bomba, 2);

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(jsonPath("$[0].*", hasSize(2)))
				.andExpect(jsonPath("$[0].equipo.*", hasSize(3)))
				.andExpect(jsonPath("$[0].equipo.id").value(bomba.getId()))
				.andExpect(jsonPath("$[0].equipo.codigo").value("BOM-001"))
				.andExpect(jsonPath("$[0].equipo.nombre").value("Bomba de agua"))
				.andExpect(jsonPath("$[0].incidencias").value(2));
	}

	@Test
	void noCuentaLasIncidenciasDescartadas() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		Equipo compresor = equipo("COM-001", "Compresor");
		incidencias(bomba, 1);
		for (int i = 1; i <= 3; i++) {
			Incidencia descartada = incidencia(compresor, "Descartada " + i);
			descartada.descartar();
			incidencias.save(descartada);
		}

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].equipo.codigo").value("BOM-001"));
	}

	@Test
	void losEquiposSinIncidenciasNoAparecen() throws Exception {
		equipo("BOM-001", "Bomba de agua");

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void pordefectoDevuelveComoMaximoCinco() throws Exception {
		for (int i = 1; i <= 7; i++) {
			incidencias(equipo("EQ-00" + i, "Equipo " + i), 1);
		}

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias"))
				.andExpect(jsonPath("$", hasSize(5)));
	}

	@Test
	void elParametroLimiteAcotaElNumeroDeEquipos() throws Exception {
		for (int i = 1; i <= 4; i++) {
			incidencias(equipo("EQ-00" + i, "Equipo " + i), 1);
		}

		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias").param("limite", "2"))
				.andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	void unLimiteFueraDeRangoDevuelve400() throws Exception {
		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias").param("limite", "0"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
		mvc.perform(get("/api/indicadores/equipos-con-mas-incidencias").param("limite", "21"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
	}

		// --- Tiempos de resolución ---

	@Test
	void sinIncidenciasCerradasLaMediaEsNulaYLasCuatroPrioridadesVanAcero() throws Exception {
		mvc.perform(get("/api/indicadores/tiempos-resolucion"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.*", hasSize(3)))
				.andExpect(jsonPath("$.cerradas").value(0))
				.andExpect(jsonPath("$.mediaHoras").value(nullValue()))
				.andExpect(jsonPath("$.porPrioridad", hasSize(4)))
				.andExpect(jsonPath("$.porPrioridad[*].prioridad", contains("CRITICA", "ALTA", "MEDIA", "BAJA")))
				.andExpect(jsonPath("$.porPrioridad[*].cerradas", contains(0, 0, 0, 0)))
				.andExpect(jsonPath("$.porPrioridad[0].mediaHoras").value(nullValue()));
	}

	@Test
	void calculaLaMediaEnHorasDeLasIncidenciasCerradas() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		cerrada(bomba, Prioridad.MEDIA, 2);
		cerrada(bomba, Prioridad.MEDIA, 4);

		mvc.perform(get("/api/indicadores/tiempos-resolucion"))
				.andExpect(jsonPath("$.cerradas").value(2))
				.andExpect(jsonPath("$.mediaHoras").value(3.0));
	}

	@Test
	void redondeaLaMediaAUnDecimal() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		cerrada(bomba, Prioridad.MEDIA, 1);
		cerrada(bomba, Prioridad.MEDIA, 1);
		cerrada(bomba, Prioridad.MEDIA, 2);

		// (1 + 1 + 2) / 3 = 1,333… horas
		mvc.perform(get("/api/indicadores/tiempos-resolucion"))
				.andExpect(jsonPath("$.mediaHoras").value(1.3));
	}

	@Test
	void desglosaLaMediaPorPrioridad() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		cerrada(bomba, Prioridad.CRITICA, 2);
		cerrada(bomba, Prioridad.CRITICA, 4);
		cerrada(bomba, Prioridad.BAJA, 10);

		mvc.perform(get("/api/indicadores/tiempos-resolucion"))
				.andExpect(jsonPath("$.cerradas").value(3))
				.andExpect(jsonPath("$.porPrioridad[0].prioridad").value("CRITICA"))
				.andExpect(jsonPath("$.porPrioridad[0].cerradas").value(2))
				.andExpect(jsonPath("$.porPrioridad[0].mediaHoras").value(3.0))
				.andExpect(jsonPath("$.porPrioridad[1].prioridad").value("ALTA"))
				.andExpect(jsonPath("$.porPrioridad[1].cerradas").value(0))
				.andExpect(jsonPath("$.porPrioridad[1].mediaHoras").value(nullValue()))
				.andExpect(jsonPath("$.porPrioridad[3].prioridad").value("BAJA"))
				.andExpect(jsonPath("$.porPrioridad[3].cerradas").value(1))
				.andExpect(jsonPath("$.porPrioridad[3].mediaHoras").value(10.0))
				.andExpect(jsonPath("$.porPrioridad[0].*", hasSize(3)));
	}

	@Test
	void soloContarLasIncidenciasCerradas() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua");
		cerrada(bomba, Prioridad.MEDIA, 6);
		incidencia(bomba, "Abierta");
		Incidencia descartada = incidencia(bomba, "Descartada");
		descartada.descartar();
		incidencias.save(descartada);

		mvc.perform(get("/api/indicadores/tiempos-resolucion"))
				.andExpect(jsonPath("$.cerradas").value(1))
				.andExpect(jsonPath("$.mediaHoras").value(6.0));
	}
}