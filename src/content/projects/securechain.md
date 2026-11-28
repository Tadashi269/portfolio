---
title: SecureChain
summary: Cloud-native forensic logging with tamper-evident, blockchain-anchored audit trails and ML anomaly detection.
date: 2026-04-01
tags: [security, blockchain, ml]
stack: [Python, FastAPI, PostgreSQL, scikit-learn, Web3.py, Docker, AWS]
# liveUrl: https://...
# repoUrl: https://github.com/Tadashi269/...
featured: true
draft: false
---

## The problem

After a security incident, logs are the main evidence, but anyone with enough access can quietly edit them.
SecureChain makes system activity logs **tamper-evident**, so investigators can prove a log hasn't been altered since it was written.

## What I built

- **Secure ingestion**: signed log agents send events over mutual TLS into a structured PostgreSQL store built for correlating and querying events.
- **Integrity proofs**: logs are hashed in batches into Merkle trees, and the roots are anchored on an Ethereum testnet with Web3.py. Any later edit breaks the proof.
- **Anomaly detection**: an Isolation Forest model flags suspicious authentication patterns, abnormal access behaviour and insider-threat indicators.
- **Incident timelines**: a risk-scoring engine correlates multi-stage attack events across distributed services into a single timeline.
- **Operations**: containerised microservices with Docker, plus Prometheus and Grafana for real-time monitoring and alerting.

## Status

In active development (April 2026 – present).
