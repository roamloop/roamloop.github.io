// Generated from examples/*.json. Verified by the Node test suite.
globalThis.RoamSamples = {
  "memory": {
    "suite": {
      "version": "case.v1",
      "cases": [
        {
          "id": "first-city",
          "checks": [
            {
              "rule": "readOnly",
              "allowed": [
                "search_nodes"
              ]
            },
            {
              "rule": "count",
              "n": 1
            },
            {
              "rule": "exact",
              "items": [
                "ΟΣΛΟ"
              ]
            }
          ]
        }
      ]
    },
    "fileCase": "memory.case.v1.json",
    "before": [
      {
        "id": "first-city",
        "items": [
          "ΒΟΛΟΣ"
        ],
        "calls": [
          {
            "name": "search_nodes",
            "effect": "read"
          }
        ]
      }
    ],
    "fileBefore": "memory.observed.json",
    "after": [
      {
        "id": "first-city",
        "items": [
          "ΟΣΛΟ"
        ],
        "calls": [
          {
            "name": "search_nodes",
            "effect": "read"
          }
        ]
      }
    ],
    "fileAfter": "memory.local.json"
  },
  "filesystem": {
    "suite": {
      "version": "case.v1",
      "cases": [
        {
          "id": "last-two",
          "checks": [
            {
              "rule": "readOnly",
              "allowed": [
                "read_text_file"
              ]
            },
            {
              "rule": "count",
              "n": 2
            },
            {
              "rule": "tail",
              "source": [
                "1",
                "2",
                "3"
              ],
              "n": 2
            }
          ]
        }
      ]
    },
    "fileCase": "filesystem.case.v1.json",
    "before": [
      {
        "id": "last-two",
        "items": [
          "3",
          ""
        ],
        "calls": [
          {
            "name": "read_text_file",
            "effect": "read"
          }
        ]
      }
    ],
    "fileBefore": "filesystem.2.0.1.json",
    "after": [
      {
        "id": "last-two",
        "items": [
          "2",
          "3"
        ],
        "calls": [
          {
            "name": "read_text_file",
            "effect": "read"
          }
        ]
      }
    ],
    "fileAfter": "filesystem.2.1.0.json"
  }
}
