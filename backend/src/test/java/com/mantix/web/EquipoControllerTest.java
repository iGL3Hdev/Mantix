package com.mantix.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;

import java.time.LocalDate;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mantix.TestcontainersConfiguration;
import com.mantix.domain.Equipo;
import com.mantix.domain.Ubicacion;
import com.mantix.repository.EquipoRepository;
import com.mantix.repository.UbicacionRepository;

// Sin @Transactional a propósito: la petición debe cargar los datos ella sola,
// como en producción (open-in-view=false), y los datos se borran en @AfterEach.
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
public class EquipoControllerTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private EquipoRepository equipos;

	@Autowired
	private UbicacionRepository ubicaciones;

	private Ubicacion zonaA;
	private Ubicacion zonaB;

	@BeforeEach
	void prepararUbicaciones() {
		var todas = ubicaciones.findAll(Sort.by("nombre"));
		zonaA = todas.get(0);
		zonaB = todas.get(1);
	}

	@AfterEach
	void limpiar() {
		equipos.deleteAll();
	}

	private Equipo equipo(String codigo, String nombre, Ubicacion ubicacion) {
		return equipos.save(new Equipo(codigo, nombre, ubicacion, LocalDate.of(2026, 10, 18)));
	}

	@Test
	void listaLosEquiposOrdenadosPorCodigo() throws Exception {
		equipo("MOT-001", "Motor de cinta", zonaA);
		equipo("BOM-001", "Bomba de agua", zonaA);
		equipo("COM-001", "Compresor", zonaB);

		mvc.perform(get("/api/equipos"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.contenido[*].codigo", contains("BOM-001", "COM-001", "MOT-001")));
	}

	@Test
	void cadaEquipoExponeSusNueveCamposConLaUbicacionResumida() throws Exception {
		equipo("BOM-001", "Bomba de agua", zonaA);

		mvc.perform(get("/api/equipos"))
				.andExpect(jsonPath("$.contenido[0].*", hasSize(9)))
				.andExpect(jsonPath("$.contenido[0].id").isNumber())
				.andExpect(jsonPath("$.contenido[0].codigo").value("BOM-001"))
				.andExpect(jsonPath("$.contenido[0].nombre").value("Bomba de agua"))
				.andExpect(jsonPath("$.contenido[0].estado").value("OPERATIVO"))
				.andExpect(jsonPath("$.contenido[0].fechaAlta").value("2026-10-18"))
				.andExpect(jsonPath("$.contenido[0].ubicacion.*", hasSize(2)))
				.andExpect(jsonPath("$.contenido[0].ubicacion.id").value(zonaA.getId()))
				.andExpect(jsonPath("$.contenido[0].ubicacion.nombre").value(zonaA.getNombre()));
	}

	@Test
	void filtraPorEstado() throws Exception {
		equipo("BOM-001", "Bomba de agua", zonaA);
		Equipo averiado = new Equipo("COM-001", "Compresor", zonaA, LocalDate.of(2026, 10, 18));
		averiado.marcarAveriado();
		equipos.save(averiado);

		mvc.perform(get("/api/equipos").param("estado", "AVERIADO"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido", hasSize(1)))
				.andExpect(jsonPath("$.contenido[*].estado", everyItem(is("AVERIADO"))))
				.andExpect(jsonPath("$.contenido[0].codigo").value("COM-001"));
	}

	@Test
	void filtraPorUbicacion() throws Exception {
		equipo("BOM-001", "Bomba de agua", zonaA);
		equipo("COM-001", "Compresor", zonaB);

		mvc.perform(get("/api/equipos").param("ubicacionId", zonaB.getId().toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido", hasSize(1)))
				.andExpect(jsonPath("$.contenido[0].codigo").value("COM-001"));
	}

	@Test
	void buscaPorTextoEnCodigoYNombreSinDistinguirMayusculas() throws Exception {
		equipo("BOM-001", "Bomba de agua", zonaA);
		equipo("COM-001", "Compresor", zonaA);
		equipo("MOT-001", "Motor de la bomba auxiliar", zonaA);

		mvc.perform(get("/api/equipos").param("q", "bomba"))
				.andExpect(jsonPath("$.contenido[*].codigo", contains("BOM-001", "MOT-001")));

		mvc.perform(get("/api/equipos").param("q", "com-0"))
				.andExpect(jsonPath("$.contenido[*].codigo", contains("COM-001")));
	}

	@Test
	void sinFiltrosNoDescartaNingunEquipo() throws Exception {
		equipo("BOM-001", "Bomba de agua", zonaA);
		equipo("COM-001", "Compresor", zonaB);

		mvc.perform(get("/api/equipos"))
				.andExpect(jsonPath("$.contenido", hasSize(2)));
	}

	@Test
	void devuelveUnEquipoPorId() throws Exception {
		Equipo bomba = equipo("BOM-001", "Bomba de agua", zonaA);

		mvc.perform(get("/api/equipos/{id}", bomba.getId()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(bomba.getId()))
				.andExpect(jsonPath("$.codigo").value("BOM-001"))
				.andExpect(jsonPath("$.ubicacion.nombre").value(zonaA.getNombre()));
	}

	@Test
	void unEquipoQueNoExisteDevuelve404() throws Exception {
		mvc.perform(get("/api/equipos/{id}", 999999))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.codigo").value("NO_ENCONTRADO"))
				.andExpect(jsonPath("$.detail").value("El equipo 999999 no existe."));
	}

	@Test
	void unEstadoInvalidoDevuelve400() throws Exception {
		mvc.perform(get("/api/equipos").param("estado", "ROTO"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
	}

	// --- Paginación y ordenación ---

	private void variosEquipos(int cuantos) {
		for (int i = 1; i <= cuantos; i++) {
			equipo(String.format("EQ-%03d", i), "Equipo " + i, zonaA);
		}
	}

	@Test
	void laRespuestaTrae5CamposDePaginacionConValoresPorDefecto() throws Exception {
		variosEquipos(3);

		mvc.perform(get("/api/equipos"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.*", hasSize(5)))
				.andExpect(jsonPath("$.pagina").value(0))
				.andExpect(jsonPath("$.tamano").value(20))
				.andExpect(jsonPath("$.totalElementos").value(3))
				.andExpect(jsonPath("$.totalPaginas").value(1));
	}

	@Test
	void devuelveLaPaginaPedidaYElTotalDeElementosYDePaginas() throws Exception {
		variosEquipos(5);

		mvc.perform(get("/api/equipos").param("page", "1").param("size", "2"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido[*].codigo", contains("EQ-003", "EQ-004")))
				.andExpect(jsonPath("$.pagina").value(1))
				.andExpect(jsonPath("$.tamano").value(2))
				.andExpect(jsonPath("$.totalElementos").value(5))
				.andExpect(jsonPath("$.totalPaginas").value(3));
	}

	@Test
	void laUltimaPaginaPuedeTenerMenosElementos() throws Exception {
		variosEquipos(5);

		mvc.perform(get("/api/equipos").param("page", "2").param("size", "2"))
				.andExpect(jsonPath("$.contenido[*].codigo", contains("EQ-005")));
	}

	@Test
	void unaPaginaPasadaDelFinalVieneVaciaPeroConElTotal() throws Exception {
		variosEquipos(3);

		mvc.perform(get("/api/equipos").param("page", "9"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido", hasSize(0)))
				.andExpect(jsonPath("$.totalElementos").value(3));
	}

	@Test
	void laPaginacionRespetaLosFiltros() throws Exception {
		equipo("BOM-001", "Bomba uno", zonaA);
		equipo("BOM-002", "Bomba dos", zonaA);
		equipo("BOM-003", "Bomba tres", zonaA);
		equipo("COM-001", "Compresor", zonaA);

		mvc.perform(get("/api/equipos").param("q", "bom").param("size", "2"))
				.andExpect(jsonPath("$.contenido", hasSize(2)))
				.andExpect(jsonPath("$.totalElementos").value(3))
				.andExpect(jsonPath("$.totalPaginas").value(2));
	}

	@Test
	void ordenaPorElCampoPedidoEnElSentidoIndicado() throws Exception {
		equipo("MOT-001", "Motor", zonaA);
		equipo("BOM-001", "Bomba", zonaA);
		equipo("COM-001", "Compresor", zonaA);

		mvc.perform(get("/api/equipos").param("sort", "nombre,desc"))
				.andExpect(jsonPath("$.contenido[*].nombre", contains("Motor", "Compresor", "Bomba")));

		mvc.perform(get("/api/equipos").param("sort", "nombre"))
				.andExpect(jsonPath("$.contenido[*].nombre", contains("Bomba", "Compresor", "Motor")));
	}

	@Test
	void ordenaTambienPorEstadoYPorFechaDeAlta() throws Exception {
		equipo("BOM-001", "Bomba", zonaA);
		Equipo averiado = new Equipo("COM-001", "Compresor", zonaA, LocalDate.of(2026, 9, 1));
		averiado.marcarAveriado();
		equipos.save(averiado);

		mvc.perform(get("/api/equipos").param("sort", "estado,desc"))
				.andExpect(jsonPath("$.contenido[0].codigo").value("BOM-001"));

		mvc.perform(get("/api/equipos").param("sort", "fechaAlta,asc"))
				.andExpect(jsonPath("$.contenido[0].codigo").value("COM-001"));
	}

	@Test
	void unCampoDeOrdenNoPermitidoDevuelve400() throws Exception {
		mvc.perform(get("/api/equipos").param("sort", "contrasena,asc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
	}

	@Test
	void unSentidoDeOrdenNoValidoDevuelve400() throws Exception {
		mvc.perform(get("/api/equipos").param("sort", "codigo,arriba"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
	}

	@Test
	void unaPaginaNegativaDevuelve400() throws Exception {
		mvc.perform(get("/api/equipos").param("page", "-1"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"));
	}

	@Test
	void unTamanoFueraDeRangoDevuelve400() throws Exception {
		mvc.perform(get("/api/equipos").param("size", "0"))
				.andExpect(status().isBadRequest());
		mvc.perform(get("/api/equipos").param("size", "101"))
				.andExpect(status().isBadRequest());
	}

}
