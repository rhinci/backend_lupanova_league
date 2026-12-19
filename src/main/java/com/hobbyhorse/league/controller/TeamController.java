package com.hobbyhorse.league.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.ResponseEntity;

import com.hobbyhorse.league.model.Team;
import com.hobbyhorse.league.model.TeamStats;
import com.hobbyhorse.league.repository.TeamRepository;
import com.hobbyhorse.league.error.BadRequestException;
import com.hobbyhorse.league.model.User;
import com.hobbyhorse.league.security.AuthInterceptor;
import com.hobbyhorse.league.security.AccessPolicy;
import com.hobbyhorse.league.cache.StatsCache;

import jakarta.validation.Valid;
import java.util.Set;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import jakarta.servlet.http.HttpServletRequest;


@RestController
@RequestMapping("/api/teams")
public class TeamController {

    private final TeamRepository teamRepository;
    private final Validator validator;
    private final AccessPolicy accessPolicy;
    private final StatsCache statsCache;

    public TeamController(TeamRepository teamRepository, Validator validator,
                          AccessPolicy accessPolicy, StatsCache statsCache) {
        this.teamRepository = teamRepository;
        this.validator = validator;
        this.accessPolicy = accessPolicy;
        this.statsCache = statsCache;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Team create(@Valid @RequestBody Team team, HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthInterceptor.CURRENT_USER);
        team.setId(null);
        team.setOwnerId(user.getId());
        Team saved = teamRepository.save(team);
        statsCache.evict();
        return saved;
    }

    @GetMapping
    public List<Team> list(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int offset,
            @RequestParam(required = false) Integer limit) {
        if (offset < 0) {
            throw new BadRequestException("offset не может быть отрицательным", "offset");
        }
        if (limit != null && limit < 1) {
            throw new BadRequestException("limit должен быть не меньше 1", "limit");
        }
        long maxCount = (limit == null) ? Long.MAX_VALUE : limit;
        List<Team> source = (q == null || q.isBlank())
                ? teamRepository.findAll()
                : teamRepository.searchByName(q);
        return source.stream()
                .filter(team -> city == null || team.getCity().equalsIgnoreCase(city))
                .skip(offset)
                .limit(maxCount)
                .toList();
    }

    @GetMapping("/stats")
    public ResponseEntity<List<TeamStats>> stats() {
        List<TeamStats> cached = statsCache.get();
        if (cached != null) {
            return ResponseEntity.ok().header("X-Cache", "HIT").body(cached);
        }
        List<TeamStats> fresh = teamRepository.stats();
        statsCache.put(fresh);
        return ResponseEntity.ok().header("X-Cache", "MISS").body(fresh);
    }

    @GetMapping("/{id}")
    public Team get(@PathVariable Long id) {
        return findOrThrow(id);
    }

    @PatchMapping("/{id}")
    public Team update(@PathVariable Long id, @RequestBody Team changes,
                       HttpServletRequest request) {
        Team current = findOrThrow(id);
        accessPolicy.checkCanModify(request, current);

        Team updated = new Team();
        updated.setId(current.getId());
        updated.setOwnerId(current.getOwnerId());
        updated.setName(changes.getName() != null ? changes.getName() : current.getName());
        updated.setCity(changes.getCity() != null ? changes.getCity() : current.getCity());
        updated.setMaxPlayers(changes.getMaxPlayers() != null
                ? changes.getMaxPlayers() : current.getMaxPlayers());

        Set<ConstraintViolation<Team>> violations = validator.validate(updated);
        if (!violations.isEmpty()) {
            ConstraintViolation<Team> violation = violations.iterator().next();
            throw new BadRequestException(
                    violation.getMessage(), violation.getPropertyPath().toString());
        }
        Team saved = teamRepository.save(updated);
        statsCache.evict();
        return saved;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        Team current = findOrThrow(id);
        accessPolicy.checkCanModify(request, current);
        teamRepository.deleteById(id);
        statsCache.evict();
    }

    private Team findOrThrow(Long id) {
        return teamRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Команда не найдена"));
    }
}
