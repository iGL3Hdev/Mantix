package com.mantix.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mantix.domain.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmail(String email);
    
}
