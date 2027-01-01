import ExpoModulesCore
import UIKit

final class GuidePageControlView: ExpoView {
  let control = UIPageControl()
  let onPageChange = EventDispatcher()
  var selectedPage = 0

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    control.accessibilityLabel = "Guide page"
    control.allowsContinuousInteraction = true
    control.addTarget(self, action: #selector(pageChanged), for: .valueChanged)
    addSubview(control)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    control.frame = bounds
  }

  func updatePage() {
    control.currentPage = max(0, min(selectedPage, control.numberOfPages - 1))
  }

  @objc private func pageChanged() {
    selectedPage = control.currentPage
    onPageChange(["page": selectedPage])
  }
}
