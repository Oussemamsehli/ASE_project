package tn.ase.backend.service.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import tn.ase.backend.model.Utilisateur;
import tn.ase.backend.repository.UtilisateurRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UtilisateurRepository utilisateurRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        System.out.println("CustomUserDetailsService - Chargement de l'utilisateur : " + email);
        Utilisateur u = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur non trouvé: " + email));
        System.out.println("CustomUserDetailsService - Utilisateur trouvé: " + u.getEmail() + ", mot de passe: " + u.getMotDePasse());
        List<GrantedAuthority> auths = List.of(
                new SimpleGrantedAuthority("ROLE_" + u.getRole().name())
        );
        return new User(u.getEmail(), u.getMotDePasse(), auths);
    }
}