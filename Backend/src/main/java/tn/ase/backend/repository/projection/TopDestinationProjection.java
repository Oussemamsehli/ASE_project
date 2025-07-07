package tn.ase.backend.repository.projection;

/** Projection pour l’agrégat "Top destinations". */
public interface TopDestinationProjection {
    Long getDestinationId();
    String getDestination();
    Long getCount();
}
