package com.gamevault.vault.controller;

import com.gamevault.account.VaultUser;
import com.gamevault.vault.dto.VaultDto.*;
import com.gamevault.vault.model.CollectionItem.Completion;
import com.gamevault.vault.service.*;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@SecurityRequirement(name = "vaultSession")
@RequestMapping("/api")
public class VaultController {
    private final VaultService vault;
    private final ValuationService valuation;

    public VaultController(VaultService vault, ValuationService valuation) {
        this.vault = vault;
        this.valuation = valuation;
    }

    @GetMapping("/collection")
    public PageResult<Copy> copies(@AuthenticationPrincipal VaultUser user,
            @RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "") String platform,
            @RequestParam(required = false) Completion completion, @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "16") int size) {
        return vault.copies(user.id(), q, platform, completion, sort, page, size);
    }

    @GetMapping("/collection/platforms")
    public List<String> platforms(@AuthenticationPrincipal VaultUser user) { return vault.platforms(user.id()); }

    @GetMapping("/collection/{id}")
    public Copy copy(@AuthenticationPrincipal VaultUser user, @PathVariable long id) { return vault.copy(user.id(), id); }

    @PostMapping("/collection")
    @ResponseStatus(HttpStatus.CREATED)
    public Copy addCopy(@AuthenticationPrincipal VaultUser user, @Valid @RequestBody CopyInput copy) {
        return vault.addCopy(user.id(), copy);
    }

    @PutMapping("/collection/{id}")
    public Copy updateCopy(@AuthenticationPrincipal VaultUser user, @PathVariable long id, @Valid @RequestBody CopyInput copy) {
        return vault.updateCopy(user.id(), id, copy);
    }

    @DeleteMapping("/collection/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeCopy(@AuthenticationPrincipal VaultUser user, @PathVariable long id) { vault.deleteCopy(user.id(), id); }

    @GetMapping("/collection/{id}/prices")
    public List<Price> prices(@AuthenticationPrincipal VaultUser user, @PathVariable long id) { return vault.history(user.id(), id); }

    @PostMapping("/collection/{id}/prices")
    public Copy quote(@AuthenticationPrincipal VaultUser user, @PathVariable long id, @Valid @RequestBody PriceRequest request) {
        return vault.quote(user.id(), id, request);
    }

    @GetMapping("/pricing/providers")
    public Map<String, String> providers() { return vault.providers(); }

    @GetMapping("/wishlist")
    public PageResult<Wish> wishes(@AuthenticationPrincipal VaultUser user,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "16") int size) {
        return vault.wishes(user.id(), page, size);
    }

    @PostMapping("/wishlist")
    @ResponseStatus(HttpStatus.CREATED)
    public Wish addWish(@AuthenticationPrincipal VaultUser user, @Valid @RequestBody WishInput wish) {
        return vault.addWish(user.id(), wish);
    }

    @PutMapping("/wishlist/{id}")
    public Wish updateWish(@AuthenticationPrincipal VaultUser user, @PathVariable long id, @Valid @RequestBody WishInput wish) {
        return vault.updateWish(user.id(), id, wish);
    }

    @DeleteMapping("/wishlist/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeWish(@AuthenticationPrincipal VaultUser user, @PathVariable long id) { vault.deleteWish(user.id(), id); }

    @PostMapping("/wishlist/{id}/move")
    @ResponseStatus(HttpStatus.CREATED)
    public Copy moveWish(@AuthenticationPrincipal VaultUser user, @PathVariable long id, @Valid @RequestBody CopyInput copy) {
        return vault.moveWish(user.id(), id, copy);
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal VaultUser user) { return valuation.dashboard(user.id()); }
}
