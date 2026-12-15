package com.communityrepair.api;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

/** Every JAX-RS resource is served under /api. */
@ApplicationPath("/api")
public class RestApplication extends Application {
}
