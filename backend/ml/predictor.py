# Pure Python Random Forest - no scikit-learn needed
import random, json, os

MODEL_PATH = os.path.join(os.path.dirname(__file__), "risk_model.json")

class DecisionTree:
    def __init__(self, max_depth=5, min_samples=2):
        self.max_depth = max_depth
        self.min_samples = min_samples
        self.tree = None

    def _gini(self, groups, classes):
        total = sum(len(g) for g in groups)
        gini = 0.0
        for group in groups:
            size = len(group)
            if size == 0: continue
            labels = [row[-1] for row in group]
            score = sum((labels.count(c)/size)**2 for c in classes)
            gini += (1.0 - score) * (size / total)
        return gini

    def _split(self, index, value, dataset):
        return [r for r in dataset if r[index] < value], [r for r in dataset if r[index] >= value]

    def _best_split(self, dataset):
        classes = list(set(row[-1] for row in dataset))
        best_idx, best_val, best_score, best_groups = None, None, 999, None
        for idx in range(len(dataset[0]) - 1):
            for row in dataset:
                groups = self._split(idx, row[idx], dataset)
                gini = self._gini(groups, classes)
                if gini < best_score:
                    best_idx, best_val, best_score, best_groups = idx, row[idx], gini, groups
        return {'index': best_idx, 'value': best_val, 'groups': best_groups}

    def _majority(self, group):
        labels = [row[-1] for row in group]
        return max(set(labels), key=labels.count)

    def _build(self, node, depth):
        left, right = node['groups']
        del node['groups']
        if not left or not right:
            node['left'] = node['right'] = self._majority(left + right)
            return
        if depth >= self.max_depth:
            node['left'] = self._majority(left)
            node['right'] = self._majority(right)
            return
        for side, data in [('left', left), ('right', right)]:
            if len(data) <= self.min_samples:
                node[side] = self._majority(data)
            else:
                node[side] = self._best_split(data)
                self._build(node[side], depth + 1)

    def fit(self, X, y):
        dataset = [list(X[i]) + [y[i]] for i in range(len(X))]
        self.tree = self._best_split(dataset)
        self._build(self.tree, 1)

    def _predict_row(self, node, row):
        side = 'left' if row[node['index']] < node['value'] else 'right'
        if isinstance(node[side], dict):
            return self._predict_row(node[side], row)
        return node[side]

    def predict(self, row):
        return self._predict_row(self.tree, row)

    def to_dict(self): return self.tree
    def from_dict(self, d): self.tree = d


class RandomForest:
    def __init__(self, n_trees=15, max_depth=5, sample_ratio=0.8):
        self.n_trees = n_trees
        self.max_depth = max_depth
        self.sample_ratio = sample_ratio
        self.trees = []

    def fit(self, X, y):
        self.trees = []
        n = int(len(X) * self.sample_ratio)
        for _ in range(self.n_trees):
            idx = [random.randint(0, len(X)-1) for _ in range(n)]
            Xs, ys = [X[i] for i in idx], [y[i] for i in idx]
            t = DecisionTree(max_depth=self.max_depth)
            t.fit(Xs, ys)
            self.trees.append(t)

    def predict(self, row):
        votes = [t.predict(row) for t in self.trees]
        return max(set(votes), key=votes.count)

    def save(self, path):
        with open(path, 'w') as f:
            json.dump([t.to_dict() for t in self.trees], f)

    def load(self, path):
        with open(path, 'r') as f:
            data = json.load(f)
        self.trees = []
        for d in data:
            t = DecisionTree()
            t.from_dict(d)
            self.trees.append(t)


def train_and_save():
    random.seed(42)
    X, y = [], []
    for _ in range(200):
        X.append([random.uniform(80,100), random.uniform(70,100), random.uniform(70,100)]); y.append("Safe")
    for _ in range(150):
        X.append([random.uniform(60,79), random.uniform(45,69), random.uniform(45,69)]); y.append("Medium Risk")
    for _ in range(100):
        X.append([random.uniform(20,59), random.uniform(20,44), random.uniform(20,44)]); y.append("High Risk")
    model = RandomForest()
    model.fit(X, y)
    model.save(MODEL_PATH)
    print("ML model trained and saved!")
    return model

_model = None

def load_model():
    global _model
    if _model: return _model
    m = RandomForest()
    if os.path.exists(MODEL_PATH):
        try: m.load(MODEL_PATH); _model = m; return _model
        except: pass
    _model = train_and_save()
    return _model

def predict_risk(attendance, assignment_score, exam_score):
    model = load_model()
    risk_level = model.predict([attendance, assignment_score, exam_score])
    reasons = []
    if attendance < 60: reasons.append("critically low attendance")
    elif attendance < 75: reasons.append("low attendance")
    if exam_score < 40: reasons.append("very poor exam performance")
    elif exam_score < 55: reasons.append("below average exam scores")
    if assignment_score < 40: reasons.append("missing or incomplete assignments")
    elif assignment_score < 55: reasons.append("low assignment scores")
    if not reasons:
        reason = "Performing well across all parameters" if risk_level == "Safe" else "Borderline performance"
    else:
        reason = "Issues: " + " and ".join(reasons)
    return risk_level, reason

if __name__ == "__main__":
    train_and_save()
    print(predict_risk(45, 38, 42))
    print(predict_risk(92, 88, 85))
