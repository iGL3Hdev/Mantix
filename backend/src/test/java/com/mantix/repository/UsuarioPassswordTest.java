package com.mantix.repository;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.mantix.TestcontainersConfiguration;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class UsuarioPasswordTest {

	@Autowired
	private JdbcTemplate jdbc;

	private final BCryptPasswordEncoder codificador = new BCryptPasswordEncoder();

	@Test
	void losUsuariosInicialesTienenLaContrasenaDeDesarrollo() {
		var hashes = jdbc.queryForList("select password_hash from usuario", String.class);

		assertThat(hashes).hasSize(4);
		assertThat(hashes).allSatisfy(hash -> assertThat(codificador.matches("mantix-dev", hash)).isTrue());
	}

	@Test
	void laContrasenaNoSeGuardaEnClaro() {
		var hashes = jdbc.queryForList("select password_hash from usuario", String.class);

		assertThat(hashes).noneMatch(hash -> hash.contains("mantix-dev"));
	}
}
