package com.hobbyhorse.league.model;

import java.io.Serializable;

public record TeamStats(Long teamId, String name, String city, int playersCount, Double averageAge)
        implements Serializable {
}