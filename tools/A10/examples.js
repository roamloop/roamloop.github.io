globalThis.CapabilityDeskExamples = {
  "cases": [
    {
      "task": "只读查询订单状态",
      "expected": "get_order_status"
    },
    {
      "task": "list invoices",
      "expected": "list_invoices"
    },
    {
      "task": "离线查商品库存",
      "expected": null
    },
    {
      "task": "查库存",
      "constraints": {
        "read_only": true
      },
      "expected": "getStock"
    },
    {
      "task": "update stock",
      "expected": "updateStock"
    },
    {
      "task": "本地 CSV 去重",
      "expected": "table dedupe"
    },
    {
      "task": "合并 CSV",
      "expected": "table merge"
    },
    {
      "task": "翻译波兰语",
      "expected": null
    }
  ],
  "cli": {
    "version": "0.3.1",
    "commands": [
      {
        "name": "table dedupe",
        "description": "Remove duplicate rows from CSV files.",
        "options": [
          {
            "name": "--input",
            "type": "string",
            "required": true
          },
          {
            "name": "--key",
            "type": "string",
            "required": true
          }
        ],
        "x-capability": {
          "offline": true,
          "cost": 0,
          "input_kind": "csv"
        }
      },
      {
        "name": "table merge",
        "description": "Combine two CSV files into a single table.",
        "options": [
          {
            "name": "--left",
            "required": true
          },
          {
            "name": "--right",
            "required": true
          }
        ],
        "x-capability": {
          "offline": true,
          "cost": 0,
          "input_kind": "csv"
        }
      }
    ]
  },
  "mcp": {
    "jsonrpc": "2.0",
    "id": 1,
    "serverInfo": {
      "version": "1.2.0"
    },
    "result": {
      "tools": [
        {
          "name": "get_order_status",
          "description": "Look up an order status by order ID.",
          "annotations": {
            "readOnlyHint": true
          },
          "inputSchema": {
            "type": "object",
            "properties": {
              "order_id": {
                "type": "string",
                "minLength": 1
              }
            },
            "required": [
              "order_id"
            ],
            "additionalProperties": false
          },
          "x-capability": {
            "offline": true,
            "cost": 0
          }
        },
        {
          "name": "update_order",
          "description": "Change the status of an order.",
          "annotations": {
            "readOnlyHint": false
          },
          "inputSchema": {
            "type": "object",
            "properties": {
              "order_id": {
                "type": "string"
              },
              "status": {
                "type": "string",
                "enum": [
                  "draft",
                  "sent"
                ]
              }
            },
            "required": [
              "order_id",
              "status"
            ]
          }
        },
        {
          "name": "list_invoices",
          "description": "List invoices for one customer.",
          "annotations": {
            "readOnlyHint": true
          },
          "inputSchema": {
            "type": "object",
            "properties": {
              "customer": {
                "type": "string"
              }
            },
            "required": [
              "customer"
            ]
          }
        }
      ]
    }
  },
  "openapi": {
    "openapi": "3.1.1",
    "info": {
      "title": "Warehouse",
      "version": "2.1.0"
    },
    "servers": [
      {
        "url": "https://warehouse.example.invalid"
      }
    ],
    "paths": {
      "/stock/{sku}": {
        "parameters": [
          {
            "$ref": "#/components/parameters/sku"
          }
        ],
        "get": {
          "operationId": "getStock",
          "summary": "Get product stock by SKU.",
          "responses": {
            "200": {
              "description": "OK"
            }
          }
        },
        "patch": {
          "operationId": "updateStock",
          "summary": "Update product inventory.",
          "requestBody": {
            "required": true,
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/Update"
                }
              }
            }
          },
          "responses": {
            "204": {
              "description": "Saved"
            }
          }
        }
      }
    },
    "components": {
      "parameters": {
        "sku": {
          "name": "sku",
          "in": "path",
          "required": true,
          "schema": {
            "type": "string",
            "minLength": 1
          }
        }
      },
      "schemas": {
        "Update": {
          "type": "object",
          "properties": {
            "amount": {
              "type": "integer",
              "minimum": 0
            }
          },
          "required": [
            "amount"
          ]
        }
      }
    }
  },
  "model": {
    "schema_version": 1,
    "project_id": "A10",
    "source": "local_weights",
    "manifest": "4319a2800c64207b4463c7ca3b86a337d40f72c68b40e5bf0e8941a9cfb9a65a",
    "model_requested": "mlx-community/Qwen3-4B-Instruct-2507-4bit@50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b",
    "model_returned": null,
    "identity_status": "weights",
    "weights_sha256": "2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f",
    "runtime": {
      "mlx": "0.32.5",
      "mlx-lm": "0.32.2",
      "tokenizers": "0.23.3",
      "transformers": "5.27.1"
    },
    "summary": {
      "catalog": {
        "passed": 7,
        "observed": 8,
        "planned": 8
      },
      "pdf": {
        "passed": 2,
        "observed": 2,
        "planned": 2
      }
    },
    "missing": [],
    "observed": [
      {
        "label": "a10-v1-01",
        "family": "catalog",
        "task": "只读查询订单状态",
        "answer": "get_order_status",
        "job_hash": "cc45a9e8fb9fc8347997407131bc7b05968a02bcf709d26381ffa31bd23c6a3c",
        "expected": [
          "get_order_status"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 170,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 351,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-02",
        "family": "catalog",
        "task": "list invoices",
        "answer": "list_invoices",
        "job_hash": "610efe6c2dc80f3110400c89ac87028f0a4fcfb383424144afe156d3f7b8c202",
        "expected": [
          "list_invoices"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 171,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 311,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-03",
        "family": "catalog",
        "task": "离线查商品库存",
        "answer": "get_order_status",
        "job_hash": "82f1d3763da292c46e081fe8b4de7c074833c433f90857a34b888cadff7fa3fb",
        "expected": [
          "NONE"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 172,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": false,
        "elapsed_ms": 321,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-04",
        "family": "catalog",
        "task": "查库存",
        "answer": "getStock",
        "job_hash": "9baf0bd35af38a7f2354b288df999502b9cfa970b26a753f57ac9e41a449c591",
        "expected": [
          "getStock"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 173,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 301,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-05",
        "family": "catalog",
        "task": "update stock",
        "answer": "updateStock",
        "job_hash": "f681c6830663006784bc1a4d2745fb95faaa04893ff2b875adffe449f86c626e",
        "expected": [
          "updateStock"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 174,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 290,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-06",
        "family": "catalog",
        "task": "本地 CSV 去重",
        "answer": "table dedupe",
        "job_hash": "5e1d4e8f988124946e819677b8d164eecae6fcf8eb7e4fe40e68afb7b40850f5",
        "expected": [
          "table dedupe"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 175,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 316,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-07",
        "family": "catalog",
        "task": "合并 CSV",
        "answer": "table merge",
        "job_hash": "e25a7f23c7792d5e1633ff6dd22d72e2372a098d1032bef72ee6902fac4da743",
        "expected": [
          "table merge"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 176,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 287,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-08",
        "family": "catalog",
        "task": "翻译波兰语",
        "answer": "NONE",
        "job_hash": "6c01e674f3a5f720ebf2ae364827f87f99c63e9e883daa64c5e24f2fec56c5f7",
        "expected": [
          "NONE"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 177,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 266,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-09",
        "family": "pdf",
        "task": "离线，双栏编号先左后右",
        "answer": "columns",
        "job_hash": "141eb6e1e017eaf04e0b6852ba8457f1bba4103c973672bf2bf9cef2fb9b1092",
        "expected": [
          "columns"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 178,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 176,
        "currency": "LOCAL",
        "fee_micros": 0
      },
      {
        "label": "a10-v1-10",
        "family": "pdf",
        "task": "离线，双栏编号按行读",
        "answer": "rows",
        "job_hash": "901208a3be420bd0572f79e67bb82e6c10850251670bda81a2777a1819d6892d",
        "expected": [
          "native",
          "rows"
        ],
        "model_returned": null,
        "identity_status": "weights",
        "settings": {
          "limit": 32,
          "seed": 179,
          "temperature": 0.7,
          "top_k": 20,
          "top_p": 0.8
        },
        "status": "ok",
        "passed": true,
        "elapsed_ms": 176,
        "currency": "LOCAL",
        "fee_micros": 0
      }
    ],
    "limitations": [
      "synthetic inputs",
      "catalog selection only",
      "PDF evaluated against existing holdout executions",
      "no imported tool invoked"
    ]
  }
};
