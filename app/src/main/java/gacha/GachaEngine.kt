package com.example.circuitmaster.gacha

import kotlin.random.Random

object GachaEngine {

    fun canPullSingle(state: GachaBannerState): Boolean {
        return state.beginnerFreePulls >= 1 || state.currency >= state.singlePullCost
    }

    fun canPullTen(state: GachaBannerState): Boolean {
        val totalAvailablePulls = state.beginnerFreePulls + (state.currency / state.singlePullCost)
        return totalAvailablePulls >= 10
    }

    fun pullSingle(
        state: GachaBannerState,
        catalog: List<GachaPartItem> = CircuitGachaCatalog.items,
        random: Random = Random.Default
    ): GachaBannerState {
        if (!canPullSingle(state)) return state

        val usedFreePull = state.beginnerFreePulls >= 1
        val nextFreePulls = if (usedFreePull) state.beginnerFreePulls - 1 else state.beginnerFreePulls
        val nextCurrency = if (usedFreePull) state.currency else state.currency - state.singlePullCost

        val nextPity = state.pityCounter + 1
        val rarity = rollRarity(
            pityAfterIncrement = nextPity,
            softPityStart = state.softPityStart,
            hardPity = state.hardPity,
            random = random
        )

        val pool = catalog.filter { it.rarity == rarity }.ifEmpty { catalog }
        val picked = pool[random.nextInt(pool.size)]

        val prevCount = state.ownedCounts[picked.id] ?: 0
        val isNew = prevCount == 0
        val shardsEarned = if (isNew) 0 else when (picked.rarity) {
            ItemRarity.THREE_STAR -> 10
            ItemRarity.FOUR_STAR -> 40
            ItemRarity.FIVE_STAR -> 120
        }

        val updatedCounts = state.ownedCounts.toMutableMap().apply {
            put(picked.id, prevCount + 1)
        }

        val reward = PullReward(
            item = picked,
            isNew = isNew,
            duplicateShards = shardsEarned,
            pityAtPull = nextPity
        )

        val newPity = if (rarity == ItemRarity.FIVE_STAR) 0 else nextPity

        return state.copy(
            currency = nextCurrency,
            beginnerFreePulls = nextFreePulls,
            pityCounter = newPity,
            totalPulls = state.totalPulls + 1,
            shards = state.shards + shardsEarned,
            ownedCounts = updatedCounts,
            lastPulls = listOf(reward)
        )
    }

    fun pullTen(
        state: GachaBannerState,
        catalog: List<GachaPartItem> = CircuitGachaCatalog.items,
        random: Random = Random.Default
    ): GachaBannerState {
        if (!canPullTen(state)) return state

        val freePullsUsed = minOf(10, state.beginnerFreePulls)
        val paidPullsNeeded = 10 - freePullsUsed
        val currencySpent = paidPullsNeeded * state.singlePullCost

        var currentState = state.copy(
            currency = state.currency - currencySpent,
            beginnerFreePulls = state.beginnerFreePulls - freePullsUsed
        )
        val batchResults = mutableListOf<PullReward>()
        var gotFourStarOrHigherInTen = false

        for (step in 1..10) {
            val nextPity = currentState.pityCounter + 1
            var rarity = rollRarity(
                pityAfterIncrement = nextPity,
                softPityStart = currentState.softPityStart,
                hardPity = currentState.hardPity,
                random = random
            )

            if (step == 10 && !gotFourStarOrHigherInTen && rarity == ItemRarity.THREE_STAR) {
                rarity = ItemRarity.FOUR_STAR
            }

            if (rarity.stars >= 4) {
                gotFourStarOrHigherInTen = true
            }

            val pool = catalog.filter { it.rarity == rarity }.ifEmpty { catalog }
            val picked = pool[random.nextInt(pool.size)]

            val prevCount = currentState.ownedCounts[picked.id] ?: 0
            val isNew = prevCount == 0
            val shardsEarned = if (isNew) 0 else when (picked.rarity) {
                ItemRarity.THREE_STAR -> 10
                ItemRarity.FOUR_STAR -> 40
                ItemRarity.FIVE_STAR -> 120
            }

            val updatedCounts = currentState.ownedCounts.toMutableMap().apply {
                put(picked.id, prevCount + 1)
            }

            batchResults.add(
                PullReward(
                    item = picked,
                    isNew = isNew,
                    duplicateShards = shardsEarned,
                    pityAtPull = nextPity
                )
            )

            currentState = currentState.copy(
                pityCounter = if (rarity == ItemRarity.FIVE_STAR) 0 else nextPity,
                totalPulls = currentState.totalPulls + 1,
                shards = currentState.shards + shardsEarned,
                ownedCounts = updatedCounts
            )
        }

        return currentState.copy(lastPulls = batchResults)
    }

    private fun rollRarity(
        pityAfterIncrement: Int,
        softPityStart: Int,
        hardPity: Int,
        random: Random
    ): ItemRarity {
        if (pityAfterIncrement >= hardPity) {
            return ItemRarity.FIVE_STAR
        }

        val bonusFiveStarWeight = if (pityAfterIncrement >= softPityStart) {
            (pityAfterIncrement - softPityStart + 1) * 65
        } else {
            0
        }

        val fiveStarWeight = ItemRarity.FIVE_STAR.baseWeight + bonusFiveStarWeight
        val fourStarWeight = ItemRarity.FOUR_STAR.baseWeight
        val threeStarWeight = ItemRarity.THREE_STAR.baseWeight

        val totalWeight = (fiveStarWeight + fourStarWeight + threeStarWeight).coerceAtLeast(1)
        val roll = random.nextInt(totalWeight)

        return when {
            roll < fiveStarWeight -> ItemRarity.FIVE_STAR
            roll < fiveStarWeight + fourStarWeight -> ItemRarity.FOUR_STAR
            else -> ItemRarity.THREE_STAR
        }
    }
}