package com.hobbyhorse.league.cache;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.hobbyhorse.league.model.TeamStats;

@Component
public class StatsCache {

    private static final Logger log = LoggerFactory.getLogger(StatsCache.class);
    private static final String KEY = "teams:stats";
    private static final Duration TTL = Duration.ofSeconds(60);

    private final StringRedisTemplate redis;

    public StatsCache(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** Список из кэша или null, если его там нет (или Redis недоступен). */
    @SuppressWarnings("unchecked")
    public List<TeamStats> get() {
        try {
            String encoded = redis.opsForValue().get(KEY);
            if (encoded == null) {
                return null;
            }
            byte[] bytes = Base64.getDecoder().decode(encoded);
            try (ObjectInputStream in = new ObjectInputStream(new ByteArrayInputStream(bytes))) {
                return (List<TeamStats>) in.readObject();
            }
        } catch (Exception e) {
            log.warn("Кэш недоступен при чтении: {}", e.getMessage());
            return null;
        }
    }

    public void put(List<TeamStats> stats) {
        try {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try (ObjectOutputStream out = new ObjectOutputStream(bytes)) {
                out.writeObject(new ArrayList<>(stats));
            }
            redis.opsForValue().set(KEY, Base64.getEncoder().encodeToString(bytes.toByteArray()), TTL);
        } catch (Exception e) {
            log.warn("Кэш недоступен при записи: {}", e.getMessage());
        }
    }

    /**
     * Сбросить кэш. Если мы внутри транзакции, сбрасываем только после её коммита:
     * иначе параллельный запрос успеет закэшировать старые данные.
     */
    public void evict() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    delete();
                }
            });
        } else {
            delete();
        }
    }

    private void delete() {
        try {
            redis.delete(KEY);
        } catch (Exception e) {
            log.warn("Кэш недоступен при сбросе: {}", e.getMessage());
        }
    }
}