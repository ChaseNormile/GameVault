package com.gamevault.security;

import com.github.benmanes.caffeine.cache.*;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.web.filter.OncePerRequestFilter;

final class RequestThrottle extends OncePerRequestFilter {
    private final Cache<String, AtomicInteger> counts = Caffeine.newBuilder()
            .maximumSize(20_000).expireAfterWrite(Duration.ofMinutes(1)).build();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getServletPath();
        boolean catalog = request.getMethod().equals("GET") && path.startsWith("/api/games/");
        boolean auth = request.getMethod().equals("POST")
                && (path.equals("/api/auth/login") || path.equals("/api/auth/register"));
        if (catalog || auth) {
            String key = (catalog ? "catalog:" : "auth:") + request.getRemoteAddr();
            if (counts.get(key, ignored -> new AtomicInteger()).incrementAndGet() > (catalog ? 45 : 12)) {
                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
